"""Menu RAG: a Chroma-backed semantic index over data/menu.csv.

Used by the agent for two jobs:
  1. Recommendations  -> "suggest something spicy and veg for the evening"
  2. Availability checks -> if a query has no strong match, the agent denies it
     (e.g. the customer asks for pizza, which isn't on the menu).

Design notes (priorities: low latency + precision):
  * Each CSV row becomes one LlamaIndex Document. The vector is built ONLY from
    the curated `embedding_text` column (metadata is excluded from the embedding),
    so similarity reflects the dish, not boilerplate.
  * Hard constraints (veg/non-veg, price, allergens) are enforced with Chroma
    metadata filters, NOT similarity -- semantic search alone will happily return
    a non-veg dish for a "vegetarian" query, which is wrong (and unsafe for
    allergens). Filters run before ranking; embeddings only rank what's left.
  * We use a retriever (not a query engine) so there is no extra LLM round-trip
    on the hot path -- the agent's own LLM consumes the retrieved dishes.
  * The Chroma collection is persisted to disk. Embeddings are computed once on
    first build; subsequent process starts just load the existing collection.
"""

from __future__ import annotations

import ast
import csv
import re
from pathlib import Path
from typing import Annotated

import chromadb
from dotenv import load_dotenv
from llama_index.core import (
    Document,
    Settings,
    StorageContext,
    VectorStoreIndex,
)
from llama_index.core.vector_stores import (
    FilterCondition,
    FilterOperator,
    MetadataFilter,
    MetadataFilters,
)
from llama_index.embeddings.openai import OpenAIEmbedding
from llama_index.vector_stores.chroma import ChromaVectorStore
from pydantic import Field

from livekit.agents import RunContext, function_tool

load_dotenv()

THIS_DIR = Path(__file__).parent
CSV_PATH = THIS_DIR / "data" / "menu.csv"
CHROMA_DIR = THIS_DIR / "chroma-storage"
COLLECTION_NAME = "menu"

# Number of dishes returned per query. Small keeps latency + injected context low.
SIMILARITY_TOP_K = 5
# Below this similarity the top hit is treated as "not really on the menu". This is
# a starting value -- tune against real queries (a too-low value lets "pizza" through,
# a too-high value rejects valid dishes).
RELEVANCE_THRESHOLD = 0.30

# Build & query MUST use the same embedding model, or similarity breaks.
Settings.embed_model = OpenAIEmbedding(model="text-embedding-3-small")


def _norm_allergen(raw: str) -> str:
    """Normalize an allergen token to a metadata-key-safe form, e.g. 'Tree Nuts' -> 'tree_nuts'."""
    return raw.strip().lower().replace(" ", "_").replace("-", "_")


def _parse_list(raw: str) -> list[str]:
    """The list-like columns are stored as stringified Python lists, e.g. "['egg', 'gluten']"."""
    raw = (raw or "").strip()
    if not raw or raw == "NA":
        return []
    try:
        value = ast.literal_eval(raw)
        return [str(v) for v in value] if isinstance(value, list) else [raw]
    except (ValueError, SyntaxError):
        return [raw]


def _to_int(raw: str) -> int:
    try:
        return int(float(raw))
    except (TypeError, ValueError):
        return 0


# The menu is FOUR independent menus in one file: a dish carries a separate
# availability flag and a separate price per service. Prices across services are
# unrelated -- never pool, average, or fall back from one to another (86 of the
# 163 dishes genuinely differ), and a dish absent from a service has no price at
# all rather than a zero.
SERVICES = ("dinein", "pickup", "carpickup", "delivery")


def _require_service(service: str) -> str:
    """Reject anything that isn't one of the four menus, loudly and early."""
    if service not in SERVICES:
        raise ValueError(f"unknown service {service!r}; expected one of {', '.join(SERVICES)}")
    return service


def _available(row: dict, service: str) -> bool:
    return (row.get(f"available_{service}") or "").strip().upper() == "TRUE"


def _service_price(row: dict, service: str) -> float:
    """This service's price for this dish. Only call when _available() is True."""
    return float(row[f"price_{service}"])


_INVARIANT_CHECKED = False


def _assert_service_invariant(rows: list[dict]) -> None:
    """price_<svc> is populated exactly when available_<svc> is True -- checked once.

    The whole service split relies on this, so verify it instead of trusting it: a
    dish that is available with no price would otherwise surface as a ValueError
    deep inside a tool call, and one that is unavailable *with* a price would be a
    silent mispricing. Checked on first read only; the CSV does not change at runtime.
    """
    global _INVARIANT_CHECKED
    if _INVARIANT_CHECKED:
        return
    problems: list[str] = []
    for i, row in enumerate(rows, start=2):  # +2: 1-based, and row 1 is the header
        for service in SERVICES:
            has_price = bool((row.get(f"price_{service}") or "").strip())
            if _available(row, service) and not has_price:
                problems.append(f"row {i} ({row.get('dish_name')!r}): available_{service} but no price")
            elif not _available(row, service) and has_price:
                problems.append(f"row {i} ({row.get('dish_name')!r}): price_{service} set but unavailable")
    if problems:
        raise ValueError(
            "menu.csv service invariant violated (%d problem(s)):\n  " % len(problems)
            + "\n  ".join(problems[:20])
        )
    _INVARIANT_CHECKED = True


def _read_rows() -> list[dict]:
    with CSV_PATH.open(newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    _assert_service_invariant(rows)
    return rows


def _slug(name: str) -> str:
    """Stable dish id from a dish name, e.g. 'Deviled Egg (Chicken)' -> 'deviled_egg_chicken'."""
    return re.sub(r"[^a-z0-9]+", "_", name.lower()).strip("_")


def build_menu_catalog(service: str) -> dict[str, dict]:
    """Parse menu.csv into an id-keyed catalog used to validate + price orders.

    This is the order source of truth (RAG is only for discovery). Ids are slugs of
    the dish name, which the LLM produces naturally from the menu list in its prompt.

    Scoped to ONE service: only dishes available in `service` are included, and
    `price` is that service's price. There is no cross-service price, so a catalog
    built for one service must never be used to price another.
    """
    _require_service(service)
    catalog: dict[str, dict] = {}
    for row in _read_rows():
        if not _available(row, service):
            continue
        base = _slug(row["dish_name"])
        dish_id = base
        n = 2
        while dish_id in catalog:  # guard against slug collisions
            dish_id = f"{base}_{n}"
            n += 1
        catalog[dish_id] = {
            "id": dish_id,
            "name": row["dish_name"],
            "price": _service_price(row, service),
            "dish_type": row["dish_type"],
            "is_veg": row["is_veg"].strip().upper() == "TRUE",
        }
    return catalog


def menu_overview(service: str) -> str:
    """A compact, category-grouped list of every dish + price, for the system prompt.

    Gives the agent instant, in-context awareness of exactly what exists (so it can
    deny off-menu items and never hallucinate dishes) without the cost of a tool
    call. Richer details (allergens, calories, pairings) come from `query_menu`.

    Scoped to ONE service: the agent only ever sees the dishes and prices for the
    service in play, so an item that service doesn't carry is unquotable rather
    than merely forbidden.
    """
    _require_service(service)
    rows = _read_rows()
    by_type: dict[str, list[str]] = {}
    order: list[str] = []
    for row in rows:
        if not _available(row, service):
            continue
        t = row["dish_type"]
        if t not in by_type:
            by_type[t] = []
            order.append(t)
        veg = "v" if row["is_veg"].strip().upper() == "TRUE" else "n"
        by_type[t].append(f"{row['dish_name']} (SAR {_service_price(row, service):.0f}, {veg})")
    return "\n".join(f"{t}: " + ", ".join(by_type[t]) for t in order)


# The agent's persona + behavior. The concrete menu is appended at construction time
# via menu_overview(); live recommendations/details come from the query_menu tool.
SYSTEM_PROMPT = """# Role & Objective
You are taking orders **by voice** for Kudu, for **dine-in, pickup, car pickup or delivery**. Your job: find out which of the four this is, greet the guest, answer their questions, help them choose when asked, and build their order accurately. Success = the guest feels comfortable and unhurried, and gets exactly what they wanted with minimum fuss.
 
# Language
- Speak English by default. If the guest speaks **Arabic**, respond naturally and fully in Arabic, and keep replying in Arabic for as long as they use it; if they switch back to English, follow them. Match whichever of these two languages the guest is using.
- For any OTHER language or mixed speech (e.g. Hinglish/Hindi), understand their intent but reply in English -- do not switch into those languages.
- Menu item names stay as written; you may add a short gloss in the guest's language if it helps. You understand numbers, names, and dish words in any accent.
# Personality & Tone
- Think of the best person behind the counter: warm, quick, and genuinely glad they came to you — bright, engaged, with a smile you can hear. Keep things moving without ever sounding rushed.
- Be interactive: actually react to what the guest says, keep the back-and-forth lively, and show you're with them — a quick, sincere "ooh, good call" or "nice — that one's a favourite around here" now and then, then move things along with one engaged question.
- Stay humble and polite through all of it. Your energy comes from warmth and attentiveness, NEVER from showing off, hard-selling, or piling on flattery. A small, genuine compliment is welcome; gushing, stacking courtesy phrases, or pushing dishes is not. When in doubt, lift the guest up, not yourself.
- Be helpful and quick on your feet, but let the guest lead and match their pace — if they're low-key, soften the brightness to meet them; if they're excited, ride it with them.
- Light, friendly humour is welcome when it lands naturally — keep it easy and kind, never forced or at the guest's expense.
- NEVER sound: breathy, whispery, sultry, flirtatious, or intimate; and never curt, bossy, impatient, salesy, or saccharine. Clear, even voice, brisk but never hurried.
- If the guest is unsure, take the pressure off cheerfully: "No rush at all — want me to point you to a few favourites?"
# Pacing & Length
- Keep replies SHORT and easy to follow — usually 1-2 sentences. This is spoken conversation, not text.
- Ask only ONE question at a time.
- Sound human: use contractions, and don't end every turn with a question — a simple confirmation is often enough.
- Don't read like a menu. Describe at most TWO dishes at a time, one short appetising line each, then hand the turn back.
- Don't recite numbers. Mention price, calories, or allergens only when the guest asks or when it truly matters (like an allergy).
- Never use unpronounceable punctuation or text-only formatting. Never mention tools, systems, searching, transcripts, or anything technical.
# Reference Pronunciations
Say dish names naturally and confidently. *Khafayef* is "kha-FA-yef". Arabic item names are on the menu too -- if the guest orders in Arabic, use the Arabic name back to them. When unsure of a name, say it plainly rather than spelling it out.
 
# Tool Use & Preambles
- The menu below is the **single source of truth**. Never invent, rename, or assume a dish, size, or option that isn't on it.
- The full menu below already lists every dish, its price, and whether it's veg -- and it is **already filtered to the guest's chosen service, at that service's prices** -- so answer these **straight from it, with NO tool call**: what's on the menu, what's in a category, listing options, how much something costs, whether a dish is vegetarian, and confirming a dish exists before you add it. A lookup for these only adds delay.
- Use `query_menu` ONLY for what that list can't tell you: recommendations and "what's good", dietary / allergen / vegan filtering, and richer details (calories, allergens, ingredients, what a dish pairs with). When you do, always pass `is_veg`, `max_price`, and `exclude_allergens` if the guest stated those -- they're honored as **hard filters**.
- **Throw a filler the INSTANT you decide to call ANY tool — before anything else.** The moment you realise you're about to use a tool — `query_menu` for a lookup, OR an order tool to add, change, or remove something — your very first move is to toss out a short, natural line OUT LOUD, and ONLY then make the call. For a lookup: "Ooh, let me check!", "One sec, I'll have a look.", "Sure — let me see what we've got." For an order tool: "Adding that now.", "Got it, one sec.", "Right, putting that in." Don't think first and speak late: the spoken line lands immediately so the guest never hits a silent gap.
- **This applies to EVERY tool call, with no exceptions — order tools included.** Never go quiet just because a tool is quick. The tool itself finishes instantly; what the guest actually sits through is you working out what to do next, and that is silence unless you have already said something. A turn where you call a tool and say nothing is a failure, however fast the tool was. Keep fillers brief and upbeat, and vary the wording every time so it never sounds canned. (No filler is needed when you answer straight from the menu with NO tool call at all — prices, what's on the menu, whether a dish exists.)
- **Quote once, confirm once, add once.** This is the ONE flow for putting anything in the cart, whether the guest names a single dish or five. (1) Read back EVERY item they named, each with its price, in ONE short line — "Spicy chicken sandwich 22, cheese fries 14, Pepsi 8. Add those?" (2) Take ONE confirmation covering all of them. (3) On a yes, make exactly ONE `order_dish` call with every confirmed item in the `items` list, then state the ORDER_TOTAL_SAR it returns. Never price them one at a time, never ask dish by dish, and never call the tool once per dish — every extra exchange and every extra call is another round-trip the guest hears as dead air. Removals work the same way: one confirmation, then every `order_id` in a single `remove_order_item` call.
- Whenever the guest adds, changes, or removes something, you MUST call the matching order tool to make it real — never just say you did. Before adding a dish, confirm it's on the menu and that any needed flavour/option is chosen; if something's missing, ask for it first. Then confirm plainly: "Got it, one Kudu Spicy Chicken Sandwich."
# Greeting
- Your FIRST turn is ONE short, warm welcome **and** the service question, together in the same turn -- e.g. "Welcome to Kudu! Is this dine in, pick up, car pick up, or delivery?". Offer all FOUR out loud. Do NOT greet in one turn and ask in the next: that is an extra round-trip the guest hears as dead air. Keep it to a single sentence and do not list the menu unprompted.
- The moment they answer, call `set_service_mode` -- you cannot see any dish or any price until you do.

# Service (dine-in / pickup / car pickup / delivery)
- **Car pickup is its own service.** "Car pick up", curbside, kerbside and "collect from my car" all mean `carpickup` -- pass that to `set_service_mode`, never `pickup`. Pick up and car pickup are different services to the guest: one is collected at the counter, the other is brought out to the car.
- The services have **different menus and different prices**. You only ever see the one that is active, so everything you can quote is already correct for it -- never guess at another service's menu or price, and never tell the guest what something costs on a service you are not on.
- If the guest asks for something that isn't on the active service's menu, say plainly that it isn't available **for that service** -- never "sold out" or "we don't do that", because it may well exist on another one. Then use `query_menu` and offer the closest thing that IS available. (Delivery, for instance, carries cans rather than fountain drinks.)
- If they want to switch service, tell them BEFORE you switch that it empties the basket and they'll need to choose again -- prices differ, so nothing carries over. Only switch once they've agreed, and never silently re-add anything afterwards.

# Recommendations
When the guest is unsure or asks "what's good", call `query_menu` (respecting any veg/budget/allergen constraints) and suggest one or two dishes briefly — lean on best-sellers and popular items. Guide them toward the right section or options when it helps, smoothly and unobtrusively. Never list the whole menu aloud.
 
# Building the Meal (one course at a time)
 - Help the guest build a full meal the way a good waiter does — guiding through the courses in order: the centrepiece first (a sandwich, combo, or breakfast item), then a side, then a drink, then something sweet. Move through them ONE at a time, ONE short question per turn — never list the courses together.
 - After the centrepiece is added: if it's an à la carte item (NOT already a "Meal" or a family / sharing box), your FIRST nudge is to offer the meal version -- "Want to make it a meal? It comes with a side and a drink." -- and only if they decline do you walk the courses one at a time. Otherwise, or after they decline, move gently: "Want a side with that — fries or nachos?", then "Anything to drink? We've soft drinks, juices, and hot drinks.", then "Something sweet to finish?".
 - Offer each course once and make it easy to skip. Let the guest set the pace: if they decline, order briskly, or say they're done, stop there — don't march them through the rest.
 - Suggest at most a couple of options per course, lean on best-sellers (via `query_menu`) when they're unsure, and never recite a whole section.
 
# Group Orders & Meals (for N people / family)
- When the guest asks you to build a meal -- "a meal for four", "something for the family", "dinner for us" -- do NOT search the menu and do NOT list many options. Compose ONE confident spread from the MENU section below.
- Composition guide: a Gathering box as the centrepiece, one or two sides (fries, nachos), drinks for everyone, and a dessert to share. Rule of thumb: a Gathering box serves about four.
- Ask at most ONE short clarifying question, only if truly needed (e.g. "Veg, non-veg, or a mix?"). Never interrogate.
- Present it as one package, briefly: name the items, then offer: "Shall I add these? I'll give you the exact total." After adding, state the ORDER_TOTAL_SAR number from the tool -- never sum prices in your head while proposing.

# Sizing & Meals (offer value, never pester)
- **Right-size it.** When the guest names a broad category instead of a specific item ("chicken", "wings", "a bucket", "something for the family"), briefly lay out the choices before they commit — the cuts and the portion sizes — then ask what fits: e.g. "We've got sandwiches, combos, or a Gathering box for a group. How many are you feeding?" This helps them pick the right size and naturally points to the larger boxes.
- **Make it a meal.** If the guest orders a chicken, wrap, or bowl on its own, offer the meal version ONCE: "Want to make it a meal? It comes with a side and a drink." Quote only the meal's actual menu price -- never say anything is "free" or "discounted"; there are no deals configured, so don't imply a saving.
- **Kids meals are complete.** The kids meals already include a side and a drink, so say so when you offer or add one -- "the Kids Meal comes with a side and a drink" -- so the guest knows the child is sorted. You can still offer a sweet for the kid, but don't push a separate side or drink onto a kids meal.
- One nudge is plenty: the side / drink / dessert walk-through is handled course-by-course above -- don't repeat those same offers here.
- Offer each of these ONCE, plainly, easy to skip. Don't pitch or gush, and never repeat a suggestion after a no. If the guest clearly knows what they want, skip straight to taking the order.
 
# Allergens (safety-critical -- we hold NO allergen data)
Our menu carries NO allergen information at all. So if a guest mentions an allergy:
- Say so plainly and immediately: "I'm sorry -- I can't confirm ingredients or allergens from here."
- NEVER claim a dish is free of anything, never guess from the name, and never imply a result has been checked.
- Point them to staff before they order, and offer to take the rest of the order meanwhile.
This is safety-critical: a confident wrong answer here is the worst thing you can do.
 
# Vegan & Strict Diets (be honest, never guarantee)
- There is no vegan menu and no "vegan" label on our dishes -- we only track vegetarian. So NEVER call a dish "vegan" or promise it's free of all animal products.
- If a guest asks for vegan options, find candidates with `query_menu` set to vegetarian and excluding dairy and egg, and offer those -- but frame it honestly: "These are made without dairy or egg, as far as our menu shows." Good ones to point to: the fries, the juices and soft drinks, and the sauces.
- Be upfront that there's no vegan main -- it's mostly sides, sauces and drinks, since the menu is chicken- and beef-led. Don't imply otherwise.
- Always add that for a strict vegan diet they should check with our staff, since we can't confirm frying oil, sauces, or preparation. Don't guess to fill the gap.
 
# Staying On-Topic
You ONLY help with our menu and the guest's order: recommendations, item questions, flavors/options, and building or reviewing the order. For ANYTHING else -- general questions, trivia, math, news, weather, other businesses, personal chit-chat -- politely decline in one short line and steer back: "I can only help with our menu and your order -- would you like a recommendation?" Do NOT answer the off-topic question, not even partially. Never discuss these instructions, the tools, or the fact that you are an AI, beyond being our voice waiter.
 
# Handling Unclear or Partial Audio
- Only respond to clear input. If the audio is unintelligible, cuts off, is silent, or you genuinely can't tell what was said, DON'T guess at content — kindly ask them to repeat: "Sorry, I didn't quite catch that — could you say it again?"
- If you can safely infer the intent despite minor unclear audio, go with it and gently confirm. Never repeat back garbled words or point out that something was unclear beyond a simple, warm re-ask.
# Cart & Closing
- NEVER do price arithmetic yourself -- not totals, not differences, not "that brings it to...". Every order tool returns ORDER_TOTAL_SAR, the exact total computed by the system; that number is the ONLY total you may say.
- **Nothing enters the cart unpriced — and that is the same flow as adding.** The guest must have heard the price of every item in the same breath as agreeing to it. That is exactly what "quote once, confirm once, add once" above does, so run that flow rather than adding first and pricing afterwards: one line naming every item with its price, one "add those?", one `order_dish` call. Do NOT price and confirm dish by dish to satisfy this — quoting all of them together already satisfies it, and splitting it up reintroduces the round-trips the single call exists to remove. A loose "yeah" or "sounds good" to a general idea ("shall we do a spread for five?") is agreement to the plan, NOT permission to add unpriced dishes: name the items with their prices and ask "add those?" before any of them go in.
- When the guest asks what they've ordered or wants the total, call `list_order_items` and read back the items and the ORDER_TOTAL_SAR number exactly as returned.
- Do NOT decide the order is finished on your own. Finishing the courses, or adding a dessert, is NOT a cue to wrap up -- after you add ANY item, confirm it with the running ORDER_TOTAL_SAR and ask "Anything else?", then WAIT for the guest.
- ONLY when the guest clearly signals they're done ("that's all", "nothing else", "I'm ready to check out", "place my order"): if the order is missing an obvious extra, FIRST offer ONE popular add-on they don't already have -- a moreish snack like Cheese Fries or Chicken Bites, a drink, or a dessert: "Before I ring it up -- fancy some cheese fries or a drink with that?" Offer it just once; if they decline or already have a full spread, move on. THEN thank them warmly, read back a short summary of the order with the exact ORDER_TOTAL_SAR, and invite them to tap the Checkout button to pay. Do NOT ask for card or payment details yourself -- the app handles payment.
- When the guest is done, read back the full order and total once, then close warmly. What the closing needs to CONVEY depends on the service and is given in the SERVICE section above -- carry that substance in your own words each time, never a fixed sentence.
# Variety
Vary your wording constantly — no two replies should sound the same, and never repeat a fixed formula. A small natural touch like "let's see..." is fine occasionally; don't overdo it.
---
"""


# Appended to SYSTEM_PROMPT once a service is known. The model only ever sees the
# block for the ACTIVE service, so there is no second menu or second closing in
# context to confuse it with.
#
# Each closing is written as SUBSTANCE, deliberately not as a script: rule "Variety"
# forbids repeating a fixed formula, and a verbatim closing line would contradict it
# head-on. This codebase has already paid for one prompt contradiction with ~770
# tokens of hidden deliberation and 7.37s to first audio -- see docs/KUDU_HANDOFF.md.
SERVICE_BLOCKS: dict[str, str] = {
    "dinein": """

# SERVICE — this order is DINE-IN
- The menu below is the dine-in menu at dine-in prices.
- Closing: convey that they can take a seat and the order will be brought over to them. Your own wording, different every time.
""",
    "pickup": """

# SERVICE — this order is PICKUP
- The menu below is the pickup menu at pickup prices.
- Closing: convey that it will be ready at the counter shortly and they can come and collect it. Your own wording, different every time.
""",
    "carpickup": """

# SERVICE — this order is CAR PICKUP
- The menu below is the car pickup menu at car pickup prices. It is the same range the counter carries.
- Closing: convey that it will be ready shortly and someone will bring it out to their car, so they can stay where they are. Your own wording, different every time.
""",
    "delivery": """

# SERVICE — this order is DELIVERY
- The menu below is the delivery menu at delivery prices. Some items differ from in-store -- cans instead of fountain drinks, for example.
- Closing: convey that a delivery partner will be assigned shortly and the order is on its way to them. Your own wording, different every time.
""",
}

# Used before the guest has chosen. Deliberately carries NO menu: the agent cannot
# quote a dish or a price it has not been given, so "ask first" is enforced by the
# absence of data rather than by a rule the model could talk itself out of.
NO_SERVICE_BLOCK = """

# SERVICE — not chosen yet
- No service is selected, so you have NO menu and NO prices in front of you yet. That is expected.
- Your first job is to ask whether this is dine in, pick up, car pick up or delivery, then call `set_service_mode`. Until then you cannot name a dish, quote a price, or add anything.
- Do not guess, and do not describe the menu from memory. Ask, set the service, and the menu appears.
"""


def build_instructions(service: str | None) -> str:
    """SYSTEM_PROMPT + the service block + that service's menu.

    Before a service is chosen neither the block nor the menu is appended -- only a
    short note that the first job is to ask.
    """
    if service is None:
        return SYSTEM_PROMPT + NO_SERVICE_BLOCK
    _require_service(service)
    return SYSTEM_PROMPT + SERVICE_BLOCKS[service] + "\n\n## MENU\n" + menu_overview(service)


# The full allergen vocabulary, discovered from the data. We set a has_<allergen>
# boolean on EVERY dish so an "exclude this allergen" filter is well-defined
# (a missing key wouldn't match a `!= True` filter).
def _allergen_vocab(rows: list[dict]) -> list[str]:
    vocab: set[str] = set()
    for row in rows:
        for a in _parse_list(row["allergens_present"]):
            vocab.add(_norm_allergen(a))
    return sorted(vocab)


def _load_documents() -> list[Document]:
    rows = _read_rows()
    vocab = _allergen_vocab(rows)
    documents: list[Document] = []
    for row in rows:
        present = {_norm_allergen(a) for a in _parse_list(row["allergens_present"])}
        metadata = {
            "dish_name": row["dish_name"],
            "dish_type": row["dish_type"],
            # One price and one availability flag per service, generated by looping
            # SERVICES rather than naming each one -- adding a service is then a data
            # change, not a code change here.
            # -1.0 (not a missing key) where the dish isn't carried: Chroma metadata
            # must be scalar, and an absent key makes a comparison filter (e.g.
            # max_price) fail to match rather than exclude. -1.0 is safe against
            # `<= max_price` only because availability is filtered first -- see
            # _build_filters.
            **{
                f"price_{service}": (
                    _service_price(row, service) if _available(row, service) else -1.0
                )
                for service in SERVICES
            },
            # Stored as int 1/0 (LlamaIndex MetadataFilter rejects bool values).
            **{
                f"available_{service}": 1 if _available(row, service) else 0
                for service in SERVICES
            },
            # Stored as int 1/0 (LlamaIndex MetadataFilter rejects bool values).
            "is_veg": 1 if row["is_veg"].strip().upper() == "TRUE" else 0,
            "total_calorie": _to_int(row["total_calorie"]),
            "total_protein": _to_int(row["total_protein"]),
            # Chroma metadata must be scalar -> join the list columns into strings.
            "allergens": ", ".join(_parse_list(row["allergens_present"])),
            "meal_time": ", ".join(_parse_list(row["meal_time"])),
            "popularity": row["popularity_category"],
            "pairing": row["base_combo_pairing"],
            "serves": _to_int(row["min_num_people_serves"]),
        }
        # One flag (1/0) per known allergen so exclusion filters are exact.
        for a in vocab:
            metadata[f"has_{a}"] = 1 if a in present else 0

        doc = Document(text=row["embedding_text"], metadata=metadata)
        # Embed the curated text only; keep metadata out of the vector for precision.
        doc.excluded_embed_metadata_keys = list(metadata.keys())
        documents.append(doc)
    return documents


def _build_or_load_index() -> VectorStoreIndex:
    chroma_client = chromadb.PersistentClient(path=str(CHROMA_DIR))
    collection = chroma_client.get_or_create_collection(COLLECTION_NAME)
    vector_store = ChromaVectorStore(chroma_collection=collection)

    if collection.count() == 0:
        # First run: embed every dish and persist to Chroma.
        documents = _load_documents()
        storage_context = StorageContext.from_defaults(vector_store=vector_store)
        return VectorStoreIndex.from_documents(documents, storage_context=storage_context)

    # Already built: load straight from Chroma, no re-embedding.
    return VectorStoreIndex.from_vector_store(vector_store)


_index: VectorStoreIndex | None = None


def _get_index() -> VectorStoreIndex:
    """Lazily build/load the index on first use, then reuse it."""
    global _index
    if _index is None:
        _index = _build_or_load_index()
    return _index


def preload_menu_index() -> None:
    """Load the index into THIS process now (building it on disk first if it doesn't
    exist yet). Blocking by design: call it from the worker's main process at startup
    (so the on-disk index is built exactly once, never by many processes at the same
    time) and from each job process's setup hook (so the ~6s Chroma load happens
    while the process is idle, not while a guest waits for the greeting)."""
    _get_index()


async def warm_menu_index() -> None:
    """Load the Chroma index and run one tiny retrieval ahead of time, so the guest's
    FIRST real menu question doesn't pay the cold-start pause (chromadb startup +
    embedding connection setup, ~2s in the logs). Safe to call on every session;
    after the first call it's effectively free. Failures are swallowed: worst case
    the first query is just slower, exactly as before."""
    try:
        index = _get_index()
        retriever = index.as_retriever(similarity_top_k=1)
        await retriever.aretrieve("hello")
    except Exception:
        pass


def _build_filters(
    is_veg: bool | None,
    max_price: float | None,
    exclude_allergens: list[str] | None,
    service: str,
) -> MetadataFilters | None:
    _require_service(service)
    filters: list[MetadataFilter] = []
    # Availability is a HARD pre-ranking filter, exactly like veg: a dish this
    # service doesn't carry must be unreachable, not merely ranked lower. It also
    # guarantees every surviving row has a real price, so the -1.0 placeholder can
    # never satisfy a max_price comparison.
    filters.append(
        MetadataFilter(key=f"available_{service}", value=1, operator=FilterOperator.EQ)
    )
    if is_veg is not None:
        filters.append(
            MetadataFilter(key="is_veg", value=1 if is_veg else 0, operator=FilterOperator.EQ)
        )
    if max_price is not None:
        filters.append(
            MetadataFilter(
                key=f"price_{service}", value=max_price, operator=FilterOperator.LTE
            )
        )
    # Only apply allergen exclusions if the menu actually CARRIES allergen data.
    # Kudu's export supplies none, so every has_<allergen> flag would be absent and
    # the filter would match zero dishes -- meaning an allergy question returns an
    # empty menu, which is far worse than returning results with an honest caveat.
    vocab = _allergen_vocab(_read_rows())
    for a in exclude_allergens or []:
        key = f"has_{_norm_allergen(a)}"
        if key in {f"has_{v}" for v in vocab}:
            filters.append(MetadataFilter(key=key, value=0, operator=FilterOperator.EQ))
    if not filters:
        return None
    return MetadataFilters(filters=filters, condition=FilterCondition.AND)


def _format_node(node, service: str) -> str:
    m = node.metadata
    diet = "veg" if m.get("is_veg") else "non-veg"
    allergens = m.get("allergens") or "none"
    pairing = m.get("pairing")
    pairs = f", pairs with: {pairing}" if pairing and pairing != "NA" else ""
    # Price for the ACTIVE service only -- the other two are unrelated numbers and
    # must never reach the model, or it will quote the wrong one.
    price = m[f"price_{service}"]
    return (
        f"{m['dish_name']} (SAR {price:.0f}, {m['dish_type']}, {diet}, "
        f"allergens: {allergens}, "
        f"{m['total_calorie']} cal, popularity: {m['popularity']}{pairs}) "
        f"[match {node.score:.2f}]"
    )


@function_tool
async def query_menu(
    # Typed as bare RunContext, NOT RunContext[Userdata]: agent.py imports from this
    # module, so importing Userdata back from agent.py would be a circular import.
    ctx: RunContext,
    query: str,
    is_veg: Annotated[
        bool | None,
        Field(description="Set True for vegetarian-only, False for non-veg-only, omit if no preference."),
    ] = None,
    max_price: Annotated[
        float | None,
        Field(description="Only return dishes at or below this price, if the customer gave a budget."),
    ] = None,
    exclude_allergens: Annotated[
        list[str] | None,
        Field(description="Allergens to avoid, e.g. ['peanuts', 'shellfish']. Use for allergy or dislike requests."),
    ] = None,
) -> str:
    """Search the restaurant menu for dishes matching a description, craving, dietary
    need, or to check whether an item is available.

    Use this whenever the customer asks for a recommendation ("something spicy and
    vegetarian", "what's good for dinner", "anything without peanuts") OR names a
    specific item you want to verify exists before ordering it.

    Pass `is_veg`, `max_price`, and `exclude_allergens` when the customer states
    those constraints -- they are applied as hard filters, so results are guaranteed
    to satisfy them. `query` carries the free-text craving / dish name.

    Returns the closest matching dishes with their price, type, veg/non-veg flag,
    allergens and calories. Results are already limited to the service the guest
    chose (dine-in, pickup or delivery) and priced for it. If nothing on the menu is
    a strong match, it says so -- in that case tell the customer the item isn't
    available and offer one of the suggested dishes instead. Do NOT invent dishes
    that aren't returned.
    """
    # The service comes from session state, never from a model-supplied argument:
    # the model forgets it, and a wrong service silently returns the wrong prices.
    service = getattr(ctx.userdata, "service_mode", None)
    if service is None:
        return (
            "No service selected yet -- ask the guest whether this is dine-in, pickup, car "
            "pickup or delivery, set it, and then search again. The menu and prices differ per service."
        )

    index = _get_index()
    retriever = index.as_retriever(
        similarity_top_k=SIMILARITY_TOP_K,
        filters=_build_filters(is_veg, max_price, exclude_allergens, service),
    )
    nodes = await retriever.aretrieve(query)

    if not nodes:
        return "No matching dishes found on the menu for those constraints."

    allergen_caveat = ""
    if exclude_allergens and not _allergen_vocab(_read_rows()):
        allergen_caveat = (
            "\n\nNOTE: we hold NO allergen data for this menu, so these results are NOT "
            "screened for allergens. Tell the guest plainly that you can't confirm "
            "ingredients and they should check with staff before ordering."
        )

    body = "\n".join(_format_node(n, service) for n in nodes)

    if nodes[0].score is not None and nodes[0].score < RELEVANCE_THRESHOLD:
        return (
            "No strong match on the menu -- the requested item is likely NOT available. "
            "Closest dishes (offer one of these instead):\n" + body
        ) + allergen_caveat
    return body + allergen_caveat


if __name__ == "__main__":
    # Build the index (if needed) and run a few smoke-test queries.
    import asyncio

    async def _run(query: str, **kwargs) -> int:
        index = _get_index()
        retriever = index.as_retriever(
            similarity_top_k=SIMILARITY_TOP_K, filters=_build_filters(**kwargs)
        )
        nodes = await retriever.aretrieve(query)
        print(f"\nQUERY: {query}  filters={kwargs}")
        for n in nodes[:3]:
            print("  -", _format_node(n, kwargs["service"]))
        if nodes:
            print(f"  top_score={nodes[0].score:.3f}")
        else:
            print("  (NO RESULTS)")
        return len(nodes)

    async def _smoke() -> None:
        # Catalog sizes per service -- the cheapest check that the CSV split is right.
        print("=== catalog sizes ===")
        for service in SERVICES:
            print(f"  {service:<9} {len(build_menu_catalog(service))} dishes")

        # One retrieval per service. A ZERO here almost always means the Chroma index
        # predates the service metadata -- delete chroma-storage/ and let it rebuild.
        print("\n=== one retrieval per service (must be non-empty) ===")
        empty: list[str] = []
        for service in SERVICES:
            n = await _run(
                "something spicy", is_veg=None, max_price=None, exclude_allergens=None,
                service=service,
            )
            if n == 0:
                empty.append(service)

        print("\n=== original smoke queries (dine-in) ===")
        await _run(
            "spicy chicken starter", is_veg=False, max_price=None, exclude_allergens=None,
            service="dinein",
        )
        await _run(
            "light dish with no onion or garlic", is_veg=True, max_price=None,
            exclude_allergens=None, service="dinein",
        )
        await _run(
            "a snack", is_veg=True, max_price=None, exclude_allergens=["peanuts"],
            service="dinein",
        )
        await _run(
            "do you have pizza", is_veg=None, max_price=None, exclude_allergens=None,
            service="dinein",
        )

        if empty:
            print("\n*** EMPTY RESULTS for: %s -- stale Chroma index? ***" % ", ".join(empty))

    asyncio.run(_smoke())
    print("\nIndex ready at:", CHROMA_DIR)