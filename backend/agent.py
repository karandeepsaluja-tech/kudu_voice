import asyncio
import json
import logging
import os
import sys
import time

sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from collections.abc import Awaitable, Callable
from dataclasses import dataclass, field
from pathlib import Path
from typing import Annotated

from dotenv import load_dotenv
from menu_rag import (
    SERVICES,
    build_instructions,
    build_menu_catalog,
    preload_menu_index,
    query_menu,
    warm_menu_index,
)
from order import OrderedDish, OrderState
from pydantic import BaseModel, Field
from openai.types.beta.realtime.session import InputAudioTranscription

from livekit.agents import (
    Agent,
    AgentServer,
    AgentSession,
    AudioConfig,
    BackgroundAudioPlayer,
    BuiltinAudioClip,
    FunctionTool,
    JobContext,
    JobProcess,
    RunContext,
    ToolError,
    cli,
    function_tool,
)
from livekit import rtc
from livekit.agents import MetricsCollectedEvent, llm, metrics
from livekit.plugins import openai

# Resolve .env relative to THIS FILE, not the working directory. A bare
# load_dotenv() reads from cwd, so a supervisor (systemd, tmux) started elsewhere
# silently gets no AGENT_NAME -- the worker then registers for automatic dispatch
# and is never sent the rooms the frontend asks for. The failure is silent: the
# page connects and nobody ever speaks.
load_dotenv(Path(__file__).resolve().parent / ".env")

logger = logging.getLogger("kudu")


class RemoveLine(BaseModel):
    """One line of a removal. Mirrors OrderLine's shape so both order tools read the same."""

    order_id: Annotated[
        str,
        Field(description="The internal `order_id` of the line to remove."),
    ]
    quantity: Annotated[
        int | None,
        Field(
            description="How many to take off this line. Omit to remove the line entirely."
        ),
    ] = None


async def _noop_push_service_mode(mode: str) -> None:
    """Default until the session wires the real RPC push in (see drive_thru_agent)."""
    return None


@dataclass
class Userdata:
    order: OrderState
    # id -> dish dict, parsed from data/menu.csv (the order source of truth).
    # EMPTY until a service is chosen: the menu and every price depend on which of
    # dine-in / pickup / carpickup / delivery is in play, so nothing correct to load
    # before the guest says. Populated by set_service_mode.
    catalog: dict[str, dict] = field(default_factory=dict)
    # "dinein" | "pickup" | "carpickup" | "delivery", or None before choosing.
    service_mode: str | None = None
    # Agent -> page push for the chosen service, wired in drive_thru_agent. Defaults
    # to a no-op so the tool never has to guard on it.
    push_service_mode: Callable[[str], Awaitable[None]] = _noop_push_service_mode


class DriveThruAgent(Agent):
    def __init__(self, *, userdata: Userdata) -> None:
        # No service yet at construction, so no menu is appended -- see
        # build_instructions. set_service_mode swaps in the real one live.
        instructions = build_instructions(userdata.service_mode)

        super().__init__(
            instructions=instructions,
            tools=[
                self.build_order_dish_tool(_all_dish_names()),
                # RAG over data/menu.csv: recommendations + availability checks.
                query_menu,
            ],
        )

    def build_order_dish_tool(self, dish_names: dict[str, str]) -> FunctionTool:
        # Every id across ALL FOUR services, because the enum is baked into the tool
        # schema once at construction -- before the guest has picked a service -- and
        # cannot be rebuilt per service. Availability is therefore enforced at call
        # time against the active catalog, below, not by the enum.
        dish_ids = list(dish_names.keys())

        # One line of the order. Declared here (not at module scope) so the dish_id
        # enum can close over `dish_ids`. The enum is deliberately kept: it costs
        # ~1090 input tokens, but it stops the model emitting an unknown id, eating a
        # ToolError and retrying -- and that retry is another round-trip, i.e. more of
        # exactly the dead air this change exists to remove.
        class OrderLine(BaseModel):
            dish_id: Annotated[
                str,
                Field(
                    description="The ID of the menu dish to add to the order.",
                    json_schema_extra={"enum": dish_ids},
                ),
            ]
            quantity: Annotated[
                int,
                Field(description="How many of this dish to add. Defaults to 1."),
            ] = 1

        @function_tool
        async def order_dish(
            ctx: RunContext[Userdata],
            items: Annotated[
                list[OrderLine],
                Field(
                    description=(
                        "Every dish to add, in ONE call. Use a single-element list for "
                        "one dish, or one element per dish when the guest names several "
                        "at once. Never call this tool more than once in a turn."
                    )
                ),
            ],
        ) -> str:
            """
            Add one or more dishes from the menu to the customer's order.

            Pass EVERY dish the guest asked for in a SINGLE call. Calling this tool once
            per dish costs a separate model round-trip each time, which the guest hears
            as silence.

            Only dishes that exist on the menu can be added. If you are unsure whether an
            item is on the menu, call `query_menu` first to confirm it — never try to add
            something that isn't on the menu.
            """
            if not items:
                raise ToolError("error: no items were given to add")

            # Validate the whole batch BEFORE mutating anything, so one bad id can't
            # leave the cart half-updated and the guest half-charged.
            service = ctx.userdata.service_mode
            if service is None:
                raise ToolError(
                    "error: no service selected yet -- ask the guest whether this is "
                    "dine-in, pickup, car pickup, or delivery before adding anything"
                )

            # The active service's menu: ids present here are orderable AND priced
            # for this service. Anything else is either off-menu or off-channel.
            catalog = ctx.userdata.catalog

            unknown = [line.dish_id for line in items if line.dish_id not in dish_names]
            if unknown:
                raise ToolError(f"error: not on the menu: {', '.join(unknown)}")

            # Known dish, wrong channel. Reported by NAME, not slug, so the model can
            # say it aloud without translating an identifier mid-sentence.
            unavailable = [
                dish_names[line.dish_id] for line in items if line.dish_id not in catalog
            ]
            if unavailable:
                raise ToolError(f"error: not available for {service}: {', '.join(unavailable)}")

            # One line per INVOCATION (not per item), so the logs answer "did the model
            # batch or chain?" directly instead of by inference from push_cart bursts.
            logger.info(
                "order_dish: 1 call, %d item(s): %s",
                len(items),
                ", ".join(f"{ln.quantity}x{ln.dish_id}" for ln in items),
            )

            added: list[OrderedDish] = []
            for line in items:
                dish = catalog[line.dish_id]
                item = OrderedDish(
                    dish_id=line.dish_id,
                    name=dish["name"],
                    price=dish["price"],
                    quantity=max(1, line.quantity),
                )
                # Each add fires order.on_change -> push_cart. Those now overlap inside
                # one tool call, so the existing coalescer collapses them into a single
                # trailing push instead of one RPC per dish.
                await ctx.userdata.order.add(item)
                added.append(item)

            noun = "item was" if len(added) == 1 else "items were"
            return (
                f"The {noun} added:\n"
                + "\n".join(item.model_dump_json() for item in added)
                + f"\nORDER_TOTAL_SAR: {ctx.userdata.order.total():.0f} (exact total, "
                "computed by the system -- when stating the total, say this number "
                "as-is, never your own arithmetic)"
            )

        return order_dish

    @function_tool
    async def remove_order_item(
        self,
        ctx: RunContext[Userdata],
        order_id: Annotated[
            list[RemoveLine],
            Field(
                description="The lines to remove. Omit `quantity` to remove a whole line, or give one to take just that many off it. Use `list_order_items` to look up `order_id`s if needed."
            ),
        ],
    ) -> str:
        """
        Removes items, or part of an item's quantity, from the user's order.

        Useful when the user asks to cancel or delete existing items (e.g., “Remove the cheeseburger”)
        or to cut one back (e.g., “make it two coffees instead of three”).

        If the `order_id`s are unknown, call `list_order_items` first to retrieve them.
        """
        items = ctx.userdata.order.items

        # Validate EVERY line before removing ANY, same guarantee as order_dish: a bad
        # id or an over-large quantity must not leave the cart half-emptied.
        not_found = [ln.order_id for ln in order_id if ln.order_id not in items]
        if not_found:
            raise ToolError(f"error: no item(s) found with order_id(s): {', '.join(not_found)}")

        # Sum per line first, so two entries naming the same order_id are checked
        # against the quantity once rather than each passing on its own.
        wanted: dict[str, int] = {}
        for ln in order_id:
            if ln.quantity is not None and ln.quantity < 1:
                raise ToolError(f"error: quantity must be at least 1 for {ln.order_id}")
            # None means "the whole line", which can't be exceeded by definition.
            wanted[ln.order_id] = (
                items[ln.order_id].quantity
                if ln.quantity is None
                else wanted.get(ln.order_id, 0) + ln.quantity
            )

        too_many = [
            f"{items[oid].name} (have {items[oid].quantity}, asked {qty})"
            for oid, qty in wanted.items()
            if qty > items[oid].quantity
        ]
        if too_many:
            raise ToolError(f"error: cannot remove more than the order holds: {', '.join(too_many)}")

        removed_items = [
            await ctx.userdata.order.reduce(oid, qty) for oid, qty in wanted.items()
        ]
        total = ctx.userdata.order.total()
        return (
            "Removed items:\n"
            + "\n".join(item.model_dump_json() for item in removed_items)
            + f"\nORDER_TOTAL_SAR: {total:.0f} (exact total, computed by the system)"
        )

    @function_tool
    async def set_service_mode(
        self,
        ctx: RunContext[Userdata],
        mode: Annotated[
            str,
            Field(
                description="Which service this order is for.",
                json_schema_extra={"enum": list(SERVICES)},
            ),
        ],
    ) -> str:
        """
        Set whether this order is dine-in, pickup, car pickup or delivery.

        Call this as soon as the guest says which one — you have no menu and no prices
        until you do. The three services have different menus AND different prices, so
        switching after items have been added CLEARS the basket; warn the guest before
        switching, and never re-add anything on your own afterwards.
        """
        if mode not in SERVICES:
            raise ToolError(
                f"error: unknown service {mode!r} -- expected one of {', '.join(SERVICES)}"
            )

        if ctx.userdata.service_mode == mode:
            return f"Already set to {mode}; nothing changed and the order was left alone."

        # Flush BEFORE repricing: the items were priced for the old service and every
        # one of them may be a different price, or absent entirely, on the new one.
        had_items = bool(ctx.userdata.order.items)
        await ctx.userdata.order.clear()

        ctx.userdata.service_mode = mode
        ctx.userdata.catalog = build_menu_catalog(mode)

        # Swap the live instructions so the model sees this service's menu and its
        # closing. Never let a failure here kill the turn -- the tool state is already
        # correct, and a silent turn is worse than slightly stale instructions.
        try:
            await self.update_instructions(build_instructions(mode))
        except llm.RealtimeError:
            logger.exception("update_instructions failed for service %s", mode)

        await ctx.userdata.push_service_mode(mode)

        cleared = (
            " The basket was cleared because prices differ between services."
            if had_items
            else ""
        )
        return (
            f"Service set to {mode}. The menu and prices are now the {mode} ones "
            f"({len(ctx.userdata.catalog)} dishes available).{cleared}"
        )

    @function_tool
    async def list_order_items(self, ctx: RunContext[Userdata]) -> str:
        """
        Retrieves the current list of items in the user's order, including each item's internal `order_id`.

        Helpful when:
        - An `order_id` is required before modifying or removing an existing item.
        - Confirming details or contents of the current order.

        Examples:
        - User requests modifying an item, but the item's `order_id` is unknown (e.g., "Change the fries from small to large").
        - User requests removing an item, but the item's `order_id` is unknown (e.g., "Remove the cheeseburger").
        - User asks about current order details (e.g., "What's in my order so far?").
        """
        items = ctx.userdata.order.items.values()
        if not items:
            return "The order is empty"

        total = ctx.userdata.order.total()
        return (
            "\n".join(item.model_dump_json() for item in items)
            + f"\nORDER_TOTAL_SAR: {total:.0f} (exact total, computed by the system -- "
            + "always state this exact number as the total)"
        )


def format_cart(userdata: Userdata) -> str:
    """Render the current order as markdown for the playground card.

    Returns an empty string when the cart is empty, which signals the
    UI to hide the card. The card itself already shows "Current order"
    in its title bar, so the body skips a heading and goes straight to
    the line items.
    """
    if not userdata.order.items:
        return ""
    lines: list[str] = []
    total = 0.0
    for item in userdata.order.items.values():
        line_total = item.price * item.quantity
        total += line_total
        qty = f"{item.quantity} × " if item.quantity > 1 else ""
        lines.append(f"- **{qty}{item.name}** · [[SAR {line_total:.0f}]]")
    lines.append("")
    lines.append(f"**Total · [[SAR {total:.0f}]]**")
    return "\n".join(lines)


def _all_dish_names() -> dict[str, str]:
    """id -> dish name across ALL services, for the order_dish enum and its errors.

    A dish carried by any service must be in the enum, because the schema is built
    once before the guest has chosen. Whether it can actually be ordered right now is
    decided at call time against the active service's catalog.
    """
    names: dict[str, str] = {}
    for service in SERVICES:
        for dish_id, dish in build_menu_catalog(service).items():
            names.setdefault(dish_id, dish["name"])
    return names


async def new_userdata() -> Userdata:
    # No catalog yet: it depends on the service, which the guest has not chosen.
    return Userdata(order=OrderState(items={}))


# The worker's health/debug HTTP server defaults to port 8081 on ALL interfaces,
# which collides with another agent already running on this shared box. Pin it to a
# free port (env-overridable, same pattern as the kapstone agent) and bind it to
# loopback -- nothing outside this machine needs to reach it.
def prewarm_process(proc: JobProcess) -> None:
    # Runs in every standby process BEFORE it is handed a call. Loading the Chroma
    # menu index here (instead of at the start of the call) takes ~6s off the wait
    # for the greeting on Railway, whose CPUs are slower per core than the dev box.
    started = time.perf_counter()
    preload_menu_index()
    logger.info("menu index preloaded in %.1fs", time.perf_counter() - started)


server = AgentServer(
    host="127.0.0.1",
    port=int(os.getenv("KUDU_AGENT_HTTP_PORT", "8082")),
    setup_fnc=prewarm_process,
    # Process start + index load can pass the 10s default on Railway's CPUs; a
    # timed-out process is thrown away and restarted, so give it room.
    initialize_process_timeout=60.0,
)


async def on_session_end(ctx: JobContext) -> None:
    report = ctx.make_session_report()
    _ = json.dumps(report.to_dict(), indent=2)


@server.rtc_session(agent_name=os.getenv("AGENT_NAME", ""), on_session_end=on_session_end)
async def drive_thru_agent(ctx: JobContext) -> None:
    userdata = await new_userdata()
    # Warm the menu index in the BACKGROUND so it overlaps session start + the
    # greeting instead of blocking them. Awaiting it here (the old behaviour) made
    # the guest sit through the ~2s cold-start in silence BEFORE the greeting even
    # began. As a background task it warms concurrently; the first query_menu still
    # transparently waits on the same idempotent load if it hasn't finished, and the
    # spoken filler + thinking-sound cover that case. Failures are already swallowed.
    asyncio.create_task(warm_menu_index())
    session = AgentSession[Userdata](
        userdata=userdata,
        # Pure speech-to-speech: the Realtime model runs its OWN turn detection
        # (server-side VAD) and transcription. We intentionally do NOT attach an
        # external STT / VAD / turn detector — those were desyncing the model's
        # conversation state and causing it to cut off and speak gibberish.
        llm=openai.realtime.RealtimeModel(
            # Pinned rather than trusting the plugin default, which can be a
            # retired preview model -- that failure looks like a connection error.
            model=os.getenv("REALTIME_MODEL", "gpt-realtime-2"),
            voice="marin",
            # Language is PINNED by default. Leaving it to auto-detect sounds
            # right for a Saudi client, but in practice brief or noisy audio gets
            # mis-detected and renders as stray non-Latin glyphs in the guest
            # bubble -- a lone "؟" instead of what they said. Galadari hit the
            # same thing with Korean glyphs and pinned it for exactly this reason.
            # Set TRANSCRIBE_LANG=ar for an Arabic-speaking demo, or "" to let it
            # auto-detect once the input audio is known to be clean.
            input_audio_transcription=InputAudioTranscription(
                model=os.getenv("TRANSCRIBE_MODEL", "gpt-4o-transcribe"),
                language=os.getenv("TRANSCRIBE_LANG", "en") or None,
                # Bias toward the vocabulary this drive-thru actually hears. An STT
                # prompt is a hint about expected words, so naming the menu's items
                # is the highest-leverage fix for domain mis-hearings.
                prompt=(
                    "A guest is ordering from Kudu for dine-in, pickup, car pickup or "
                    "delivery, speaking English. "
                    "Always transcribe in English using the Latin alphabet only. "
                    "Expect: Kudu, Khafayef, car pickup, curbside, combo, meal, sandwich, "
                    "burger, spicy chicken, Philly, jalapeno cheese melt, chicken bites, "
                    "cheese fries, nachos, hash brown, breakfast, Gathering box, "
                    "kids meal, Kudu Fit, dessert, muffin, ice cream, juice, Pepsi, "
                    "7 Up, Mirinda, cappuccino, americano, sauce, dip, no onion, "
                    "extra cheese, large, medium, small."
                ),
            ),
        ),
        max_tool_steps=10,
    )

    # Print per-turn metrics (response latency + audio-token usage) to the logs.
    @session.on("metrics_collected")
    def _on_metrics_collected(ev: MetricsCollectedEvent) -> None:
        metrics.log_metrics(ev.metrics)

    background_audio = BackgroundAudioPlayer(
        ambient_sound=AudioConfig(
            str(os.path.join(os.path.dirname(os.path.abspath(__file__)), "bg_noise.mp3")),
            # Was 1.0. Loud ambience bleeds back through the mic on speakers and
            # degrades what the model hears. Room tone should be barely noticed.
            volume=0.45,
        ),
        # Soft till-tapping that plays AUTOMATICALLY whenever the agent is busy
        # (e.g. during query_menu tool calls), so the guest never hears dead air.
        # It stops on its own the moment the agent starts speaking.
        thinking_sound=[
            # Two varied clips so it isn't a monotonous single-clip drone, at a
            # moderate volume -- audible during real lookups but sitting UNDER the
            # agent's spoken filler rather than replacing it.
            AudioConfig(BuiltinAudioClip.KEYBOARD_TYPING, volume=0.5, probability=0.7),
            AudioConfig(BuiltinAudioClip.KEYBOARD_TYPING2, volume=0.5, probability=0.4),
        ],
    )

    # Push the cart as markdown to the playground's cart view
    # whenever it changes. Coalesced + serialized: rapid changes
    # (e.g. batch-remove that pops items one at a time) collapse
    # into a single trailing push of the *latest* cart state, so
    # an empty-cart payload can't get reordered behind a stale
    # mid-state push. Fire-and-forget at the call site — the
    # function tool that mutated the order shouldn't block on the
    # RPC round-trip.
    push_pending = False
    push_running = False

    async def _push_to(identity: str, payload: str) -> None:
        try:
            await ctx.room.local_participant.perform_rpc(
                destination_identity=identity,
                method="set_cart_content",
                payload=payload,
            )
        except Exception:
            logger.exception("cart push to %s failed", identity)

    async def _push_runner() -> None:
        nonlocal push_pending, push_running
        push_running = True
        try:
            while push_pending:
                push_pending = False
                payload = format_cart(userdata)
                logger.info("push_cart: %d chars", len(payload))
                peers = list(ctx.room.remote_participants.values())
                if not peers:
                    continue
                await asyncio.gather(
                    *(_push_to(p.identity, payload) for p in peers),
                    return_exceptions=True,
                )
        finally:
            push_running = False

    async def push_cart() -> None:
        nonlocal push_pending
        push_pending = True
        if push_running:
            return
        asyncio.create_task(_push_runner())

    # Agent -> page push for the chosen service, mirroring push_cart: fire-and-forget,
    # every remote participant, exceptions swallowed. The frontend does not register
    # `set_service_mode` yet (separate pass), so EVERY call currently fails with
    # RpcError: Method not supported at destination. That is expected and must stay
    # invisible to the guest -- hence debug, not exception, and no re-raise.
    async def push_service_mode(mode: str) -> None:
        for peer in list(ctx.room.remote_participants.values()):
            try:
                await ctx.room.local_participant.perform_rpc(
                    destination_identity=peer.identity,
                    method="set_service_mode",
                    payload=mode,
                )
            except Exception as exc:
                logger.debug("service push to %s failed (frontend pass pending): %s", peer.identity, exc)

    userdata.order.on_change = push_cart
    userdata.push_service_mode = push_service_mode

    await session.start(agent=DriveThruAgent(userdata=userdata), room=ctx.room)
    await background_audio.start(room=ctx.room, agent_session=session)

    # Greet first, like someone on the headset, instead of waiting in silence. The
    # service question rides along in the SAME turn -- greeting then asking as two
    # turns is an extra round-trip the guest hears as dead air.
    await session.generate_reply(
        instructions=(
            "Greet the guest with one short, warm welcome to Kudu and, in the same "
            "breath, ask whether this is dine in, pick up, car pick up or delivery. "
            "Offer all four out loud. One brief sentence; do not list menu items."
        )
    )

    # --- Pause / Resume remote control (the web page's Pause button) ---------
    # Pause stops the agent mid-sentence and stops it listening. The session,
    # the conversation memory and the cart all stay alive, so Resume picks up
    # exactly where the guest left off.
    @ctx.room.local_participant.register_rpc_method("set_paused")
    async def _on_set_paused(data: rtc.RpcInvocationData) -> str:
        pause = data.payload.strip().lower() in ("1", "true", "pause", "on")
        if pause:
            session.interrupt()
            session.input.set_audio_enabled(False)
        else:
            session.input.set_audio_enabled(True)
        logger.info("session %s by guest", "paused" if pause else "resumed")
        return "paused" if pause else "resumed"


if __name__ == "__main__":
    # Build the on-disk menu index ONCE, here in the main process, before any job
    # process starts. Otherwise, on a fresh container with no chroma-storage/, every
    # standby process would find an empty index and try to build it at the same time.
    if len(sys.argv) > 1 and sys.argv[1] in ("start", "dev", "console"):
        preload_menu_index()
    cli.run_app(server)