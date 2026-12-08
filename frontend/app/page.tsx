"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BarVisualizer,
  LiveKitRoom,
  RoomAudioRenderer,
  useLocalParticipant,
  useRoomContext,
  useTrackTranscription,
  useVoiceAssistant,
  type TrackReferenceOrPlaceholder,
} from "@livekit/components-react";
import { ParticipantKind, Track, type RpcInvocationData } from "livekit-client";
import { MENU, CURRENCY, type Dish, type Service } from "./menu";

type ConnectionDetails = { serverUrl: string; token: string };
type CartRow = { label: string; price: string; isTotal: boolean };

// One map, used by every surface that names the service, so the badge, the bill
// meta and the checkout screen cannot drift from one another.
const SERVICE_LABEL: Record<Service, string> = {
  dinein: "Dine in",
  pickup: "Pickup",
  carpickup: "Car pickup",
  delivery: "Delivery",
};

const isService = (v: string): v is Service => v in SERVICE_LABEL;

// Service-NEUTRAL on purpose. `connecting` and `initializing` both happen before
// the guest has picked a service, so a service-specific label is impossible there
// -- and the old "Seating you" was dine-in language shown to someone who might be
// ordering delivery.
const STATUS_LABEL: Record<string, string> = {
  connecting: "Connecting",
  initializing: "Getting ready",
  listening: "Listening",
  thinking: "Considering",
  speaking: "Telling you",
  disconnected: "Away",
};

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

// --- cart thumbnails -------------------------------------------------------
// The cart payload carries only the DISPLAY NAME -- format_cart emits `item.name`,
// which is the catalog's name, which is menu.csv's `dish_name`, which is the same
// column menu.ts is generated from. So matching on the name is exact, and adding a
// dish id to the payload would mean editing format_cart and restarting the agent
// (the path that carries the money) for a cosmetic feature. Not worth it.
const normaliseDishName = (s: string) => s.replace(/\s+/g, " ").trim().toLowerCase();

// Built ONCE for the whole module, not per row.
const DISH_IMAGE_BY_NAME: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  for (const category of MENU) {
    for (const dish of category.items) {
      if (dish.image) map[normaliseDishName(dish.name)] = dish.image;
    }
  }
  return map;
})();

// `format_cart` writes "{n} × " with U+00D7, but accept x/* too so a change of
// glyph upstream degrades to "no thumbnail" rather than a wrong one.
const QTY_PREFIX = /^\s*\d+\s*[×x*]\s*/;

const dishImageForLabel = (label: string): string =>
  DISH_IMAGE_BY_NAME[normaliseDishName(label.replace(QTY_PREFIX, ""))] ?? "";

export default function Page() {
  const [details, setDetails] = useState<ConnectionDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const connect = useCallback(async () => {
    setError(null);
    setPending(true);
    try {
      const res = await fetch("/api/connection-details");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not reach the kitchen");
      setDetails(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Connection failed");
    } finally {
      setPending(false);
    }
  }, []);

  if (!details) {
    return <Landing onStart={connect} pending={pending} error={error} />;
  }

  return (
    <LiveKitRoom
      serverUrl={details.serverUrl}
      token={details.token}
      connect
      audio
      onDisconnected={() => setDetails(null)}
    >
      <Table />
      <RoomAudioRenderer />
    </LiveKitRoom>
  );
}

function Landing({
  onStart,
  pending,
  error,
}: {
  onStart: () => void;
  pending: boolean;
  error: string | null;
}) {
  return (
    <main className="landing">
      <div className="grain" aria-hidden />
      <div className="frame" aria-hidden />
      <div className="landing-inner">
        <img
          className="landing-logo reveal"
          style={{ animationDelay: "20ms" }}
          src="/kudu-logo.png"
          alt="Kudu logo"
        />
        <p className="kicker reveal" style={{ animationDelay: "60ms" }}>
          Kudu <span className="dot-sep">·</span> Voice Ordering
        </p>
        <h1 className="display reveal" style={{ animationDelay: "140ms" }}>
          Dine in, pick up, car pick up, delivery &mdash;
          <br />
          <em>just say it.</em>
        </h1>
        <p className="lede reveal" style={{ animationDelay: "300ms" }}>
          No screen to squint at, no buttons to press. Order the way you&rsquo;d talk to
          anyone at the counter &mdash; ask what&rsquo;s good, change your mind, and watch
          the order build as you go.
        </p>
        <div className="reveal" style={{ animationDelay: "380ms" }}>
          <button className="cta" onClick={onStart} disabled={pending}>
            <span>{pending ? "Connecting…" : "Start your order"}</span>
            <Arrow />
          </button>
          {error && <p className="error">{error}</p>}
        </div>
      </div>
      <p className="corner-mark" aria-hidden>
        voice ordering · open now
      </p>
    </main>
  );
}

function parseCart(payload: string): CartRow[] {
  return payload
    .split("\n")
    .map((raw) => raw.trim())
    .filter(Boolean)
    .map((raw) => {
      const priceMatch = raw.match(/\[\[([^\]]+)\]\]/);
      const price = priceMatch ? priceMatch[1] : "";
      const label = raw
        .replace(/\[\[[^\]]+\]\]/g, "")
        .replace(/\*\*/g, "")
        .replace(/^[-•\s]+/, "")
        .replace(/[·•\s]+$/, "")
        .trim();
      return { label, price, isTotal: /total/i.test(raw) };
    });
}

function Table() {
  const room = useRoomContext();
  const [cart, setCart] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [service, setService] = useState<Service | null>(null);
  // Minted only when the guest actually places the order, not on connect. Lifted
  // here so the bill and the checkout confirmation show the same one.
  const [orderNo, setOrderNo] = useState<string | null>(null);

  // The cart lives here (lifted) so both the bill and the checkout screen see it.
  useEffect(() => {
    if (!room) return;
    const handler = async (data: RpcInvocationData) => {
      setCart(data.payload);
      return "ok";
    };
    room.localParticipant.registerRpcMethod("set_cart_content", handler);
    return () => room.localParticipant.unregisterRpcMethod("set_cart_content");
  }, [room]);

  // The service is lifted the same way, for the same reason: the badge, the bill,
  // the menu panel and checkout all need it. An unrecognised payload is ignored
  // rather than thrown -- a malformed push must not tear down the room.
  useEffect(() => {
    if (!room) return;
    const handler = async (data: RpcInvocationData) => {
      const mode = data.payload.trim();
      if (isService(mode)) setService(mode);
      return "ok";
    };
    room.localParticipant.registerRpcMethod("set_service_mode", handler);
    return () => room.localParticipant.unregisterRpcMethod("set_service_mode");
  }, [room]);

  // A service switch flushes the cart backend-side, so an open checkout would be
  // showing items that no longer exist. Close it, and drop any order number from
  // before the switch -- it belongs to an order that no longer exists.
  useEffect(() => {
    setCheckoutOpen(false);
    setOrderNo(null);
  }, [service]);

  const rows = cart.trim() ? parseCart(cart) : [];
  const hasOrder = rows.some((r) => !r.isTotal);

  return (
    <main className="table">
      <div className="grain" aria-hidden />
      <header className="topbar">
        <span className="brand">
          {/* The asset is the mark only (no wordmark baked in), so it sits
              beside the existing "Kudu" rather than replacing it. */}
          <img className="brand-logo" src="/kudu-logo.png" alt="Kudu logo" />
          <span className="wordmark">Kudu</span>
        </span>
        <div className="topbar-actions">
          <span className="topbar-sub">Voice order</span>
          <button
            className={`menu-toggle ${menuOpen ? "menu-toggle-on" : ""}`}
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
          >
            <MenuGlyph />
            {menuOpen ? "Hide menu" : "View menu"}
          </button>
        </div>
      </header>

      <div className={`room ${menuOpen ? "room-split" : ""}`}>
        <section className="agent">
          <Pass service={service} />
          <Transcript />
          <Bill
            rows={rows}
            hasOrder={hasOrder}
            service={service}
            orderNo={orderNo}
            onCheckout={() => setCheckoutOpen(true)}
          />
        </section>
        {menuOpen && <MenuPanel service={service} onClose={() => setMenuOpen(false)} />}
      </div>

      {menuOpen && <div className="scrim" onClick={() => setMenuOpen(false)} aria-hidden />}
      {checkoutOpen && (
        <Checkout
          rows={rows}
          service={service}
          orderNo={orderNo}
          // Only ever mints one: placing a second time (the cart is deliberately
          // NOT cleared on placement) must not renumber the guest's order.
          onPlaced={() =>
            setOrderNo((n) => n ?? Math.floor(1000 + Math.random() * 9000).toString())
          }
          onClose={() => setCheckoutOpen(false)}
        />
      )}
    </main>
  );
}

function Pass({ service }: { service: Service | null }) {
  const { state, audioTrack } = useVoiceAssistant();
  const status = STATUS_LABEL[state ?? ""] ?? "Connecting";

  return (
    <section className={`pass pass-${state ?? "idle"}`}>
      <div className="vb-orb">
        <span className="vb-orb-ring" aria-hidden />
        <BarVisualizer
          state={state}
          barCount={5}
          trackRef={audioTrack}
          className="viz"
          options={{ minHeight: 6, maxHeight: 44 }}
        />
      </div>

      <div className="vb-mid">
        <div className={`status status-${state ?? "idle"}`}>
          <span className="status-pip" aria-hidden />
          {status}
        </div>
        {/* Empty until the guest picks a service. .vb-sub carries a min-height so
            the badge arriving mid-call doesn't shove the panel. */}
        <p className="vb-sub">{service ? SERVICE_LABEL[service] : ""}</p>
      </div>

      <Controls />
    </section>
  );
}

// The live transcription, lifted out of the cramped voice bar into its own
// readable panel: a two-voice conversation (you ↔ the waiter) that wraps
// instead of truncating, and auto-scrolls to the newest line.
type Line = { id: string; who: "you" | "waiter"; text: string; final: boolean };

// The guest transcript must always read as English. The STT occasionally
// mis-detects a brief or unclear sound as a stray non-Latin glyph (e.g. Korean)
// even with the agent's language pinned to "en", so strip anything outside the
// Latin alphabet / numbers / punctuation from the guest's lines as a guaranteed
// backstop, and drop a line entirely if nothing English-readable is left.
const toEnglish = (text: string): string =>
  text
    .replace(/[^\p{Script=Latin}\p{N}\p{P}\p{Z}\s]/gu, "")
    .replace(/\s{2,}/g, " ")
    .trim();

function Transcript() {
  const { state, agentTranscriptions } = useVoiceAssistant();
  const { localParticipant, microphoneTrack } = useLocalParticipant();

  const micRef: TrackReferenceOrPlaceholder | undefined = microphoneTrack
    ? { participant: localParticipant, source: Track.Source.Microphone, publication: microphoneTrack }
    : undefined;
  const { segments: userSegments } = useTrackTranscription(micRef);

  const lines = useMemo<Line[]>(() => {
    const waiter = (agentTranscriptions ?? []).map((s) => ({
      id: s.id,
      who: "waiter" as const,
      text: s.text,
      final: s.final,
      firstReceivedTime: s.firstReceivedTime,
    }));
    const you = (userSegments ?? [])
      .map((s) => ({
        id: s.id,
        who: "you" as const,
        text: toEnglish(s.text),
        final: s.final,
        firstReceivedTime: s.firstReceivedTime,
      }))
      .filter((s) => s.text.length > 0);
    return [...waiter, ...you]
      .sort((a, b) => (a.firstReceivedTime ?? 0) - (b.firstReceivedTime ?? 0))
      .map(({ id, who, text, final }) => ({ id, who, text, final }));
  }, [agentTranscriptions, userSegments]);

  const bodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = bodyRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [lines]);

  const liveLabel =
    state === "speaking" ? "Kudu speaking" :
    state === "thinking" ? "Considering" :
    state === "listening" ? "Listening" : "Live";

  return (
    <section className="transcript" aria-label="Conversation transcript">
      <header className="transcript-head">
        <span className="transcript-title">Conversation</span>
        <span className={`transcript-live transcript-live-${state ?? "idle"}`}>
          <span className="transcript-live-dot" aria-hidden />
          {liveLabel}
        </span>
      </header>

      <div className="transcript-body" ref={bodyRef} aria-live="polite">
        {lines.length === 0 ? (
          <p className="transcript-empty">
            Say hello, or ask for a recommendation —
            <span> your order appears here as you speak.</span>
          </p>
        ) : (
          lines.map((l, i) => (
            <div
              key={l.id}
              className={`tline tline-${l.who} ${i === lines.length - 1 ? "tline-last" : ""} ${l.final ? "" : "tline-interim"}`}
            >
              <span className="tline-who">{l.who === "you" ? "You" : "Kudu"}</span>
              <p className="tline-text">{l.text}</p>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

function Controls() {
  const { localParticipant, isMicrophoneEnabled } = useLocalParticipant();
  const room = useRoomContext();
  const [paused, setPaused] = useState(false);
  const [pausePending, setPausePending] = useState(false);

  // Pause = the waiter stops talking and stops listening, but the session,
  // the conversation memory and the cart stay alive. Resume continues
  // exactly where the guest left off.
  const togglePause = useCallback(async () => {
    if (!room || pausePending) return;
    const peers = Array.from(room.remoteParticipants.values());
    const agent = peers.find((p) => p.kind === ParticipantKind.AGENT) ?? peers[0];
    if (!agent) return;
    const next = !paused;
    setPausePending(true);
    try {
      await room.localParticipant.performRpc({
        destinationIdentity: agent.identity,
        method: "set_paused",
        payload: next ? "true" : "false",
      });
      setPaused(next);
    } catch (e) {
      console.error("pause/resume failed", e);
    } finally {
      setPausePending(false);
    }
  }, [room, paused, pausePending]);

  return (
    <div className="controls">
      <button
        className={`ctrl ${isMicrophoneEnabled ? "ctrl-on" : "ctrl-off"}`}
        onClick={() => localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled)}
        aria-label={isMicrophoneEnabled ? "Mute microphone" : "Unmute microphone"}
      >
        <MicIcon muted={!isMicrophoneEnabled} />
        <span className="ctrl-label">{isMicrophoneEnabled ? "Mute" : "Unmute"}</span>
      </button>
      <button
        className={`ctrl ${paused ? "ctrl-off" : "ctrl-on"}`}
        onClick={togglePause}
        disabled={pausePending}
        aria-label={paused ? "Resume the waiter" : "Pause the waiter"}
      >
        <PauseIcon paused={paused} />
        <span className="ctrl-label">{paused ? "Resume" : "Pause"}</span>
      </button>
      <button className="ctrl ctrl-end" onClick={() => room.disconnect()} aria-label="End order">
        <span className="ctrl-label">Close out</span>
      </button>
    </div>
  );
}

function MenuPanel({ service, onClose }: { service: Service | null; onClose: () => void }) {
  // Only the categories that still have dishes on this service. Delivery carries no
  // Ice Cream and dine-in no Combo Offer, and an empty section with a "0" beside it
  // reads as broken. `hue` is captured from the position in the UNFILTERED menu, so
  // a category keeps its thumbnail colour when the service changes -- deriving it
  // from the filtered index would repaint the whole grid on every switch.
  const visible = useMemo(() => {
    if (!service) return [];
    return MENU.map((c, ci) => ({
      name: c.name,
      hue: ci,
      items: c.items.filter((d) => d.available[service]),
    })).filter((c) => c.items.length > 0);
  }, [service]);

  const [active, setActive] = useState("");

  // Keep the active chip on something that actually exists: the first visible
  // category, re-evaluated when the service (and so the visible set) changes.
  useEffect(() => {
    const first = visible[0]?.name;
    setActive((cur) =>
      cur && visible.some((c) => slug(c.name) === cur) ? cur : first ? slug(first) : "",
    );
  }, [visible]);

  const jump = useCallback((id: string) => {
    setActive(id);
    document.getElementById(`cat-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  return (
    <section className="menu-panel" aria-label="Menu">
      <div className="menu-panel-head">
        <div>
          <h2 className="menu-title">The Menu</h2>
          <span className="menu-hint">
            {service
              ? `${SERVICE_LABEL[service]} · browse while you talk — or just say what you want`
              : "Browse while you talk — or just say what you want"}
          </span>
        </div>
        <button className="menu-close" onClick={onClose} aria-label="Close menu">
          ×
        </button>
      </div>

      {/* No service, no dishes: every price depends on the service, and showing one
          the agent will then contradict is worse than showing none. Mirrors the
          backend, which puts no menu in the model's prompt until a service is set. */}
      {!service ? (
        <div className="menu-scroll">
          <p className="menu-empty">
            Tell us how you&rsquo;re ordering
            <span>
              Say whether it&rsquo;s dine in, pick up, car pick up or delivery — the menu
              and prices differ, so we&rsquo;ll show the right ones.
            </span>
          </p>
        </div>
      ) : (
        <>
          <nav className="menu-nav" aria-label="Menu sections">
            {visible.map((c) => {
              const id = slug(c.name);
              return (
                <button
                  key={id}
                  className={`menu-chip ${active === id ? "menu-chip-on" : ""}`}
                  onClick={() => jump(id)}
                >
                  {c.name}
                </button>
              );
            })}
          </nav>

          <div className="menu-scroll">
            {visible.map((c) => (
              <section key={c.name} id={`cat-${slug(c.name)}`} className="menu-cat">
                <header className="menu-cat-head">
                  <span className="menu-cat-name">{c.name}</span>
                  <span className="menu-cat-rule" aria-hidden />
                  <span className="menu-cat-count">{c.items.length}</span>
                </header>
                <div className="menu-grid">
                  {c.items.map((d) => (
                    <DishCard key={d.name} dish={d} hue={c.hue} service={service} />
                  ))}
                </div>
              </section>
            ))}
            <p className="menu-foot" aria-hidden>
              prices in SAR
            </p>
          </div>
        </>
      )}
    </section>
  );
}

function DishCard({ dish, hue, service }: { dish: Dish; hue: number; service: Service }) {
  const initial = dish.name.charAt(0).toUpperCase();
  const price = dish.price[service];
  // The initial + glyph placeholder stays underneath as the fallback. The photo
  // sits on top of it; on any load failure we drop the <img> entirely and the
  // placeholder shows through, so a rotted CloudFront URL can never surface a
  // broken-image icon. Two dishes ship with no URL at all and take this path.
  const [imgFailed, setImgFailed] = useState(false);
  return (
    <article className="dish">
      <div className={`dish-thumb hue-${hue % 5}`} aria-hidden>
        <span className="dish-thumb-initial">{initial}</span>
        <ForkKnife />
        {dish.image && !imgFailed && (
          <img
            className="dish-photo"
            src={dish.image}
            alt={dish.name}
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
          />
        )}
        <span className={`dish-dot ${dish.veg ? "dot-veg" : "dot-nonveg"}`} title={dish.veg ? "Veg" : "Non-veg"} />
      </div>
      <div className="dish-info">
        <div className="dish-row">
          <h3 className="dish-name">{dish.name}</h3>
          <span className="dish-price">
            {CURRENCY} {price}
          </span>
        </div>
        {dish.desc && <p className="dish-desc">{dish.desc}</p>}
        <div className="dish-tags">
          {dish.popular && <span className="tag tag-pop">Popular</span>}
          {dish.cal > 0 && <span className="tag tag-cal">{dish.cal} kcal</span>}
        </div>
      </div>
    </article>
  );
}

// A small mark against a receipt line. Renders nothing at all when the dish has no
// image (Guacamole and Iced Latte carry no URL), when the name doesn't match the
// menu, or when the URL fails to load -- in each of those cases the row is exactly
// what it was before this feature, and a broken-image icon is unreachable.
// alt="" because .bill-name sits immediately beside it with the same text; giving
// the image the dish name would make a screen reader say it twice.
function BillThumb({ label }: { label: string }) {
  const [failed, setFailed] = useState(false);
  const src = dishImageForLabel(label);
  if (!src || failed) return null;
  return (
    <img
      className="bill-thumb"
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}

function Bill({
  rows,
  hasOrder,
  service,
  orderNo,
  onCheckout,
}: {
  rows: CartRow[];
  hasOrder: boolean;
  service: Service | null;
  orderNo: string | null;
  onCheckout: () => void;
}) {
  return (
    <aside className="bill">
      <div className="bill-perf" aria-hidden />
      <div className="bill-head">
        <span className="bill-brand">Kudu</span>
        {/* Both segments are conditional: the service until the guest has chosen,
            the order number until they actually place. Before either, this is empty
            -- .bill-meta carries a min-height so gaining them doesn't shift the
            ticket. The old build minted a number on connect and showed it above an
            empty ticket, which meant nothing. */}
        <span className="bill-meta">
          {service && SERVICE_LABEL[service]}
          {service && orderNo && (
            <>
              {" "}
              <span className="dot-sep">·</span>{" "}
            </>
          )}
          {orderNo && <>Order №&nbsp;{orderNo}</>}
        </span>
      </div>
      <div className="bill-rule" aria-hidden />

      {rows.length === 0 ? (
        <p className="bill-empty">
          Nothing on the ticket yet.
          <span>Your order appears here as you say it.</span>
        </p>
      ) : (
        <div className="bill-rows">
          {rows.map((row, i) => (
            <div key={i} className={`bill-row ${row.isTotal ? "bill-row-total" : ""}`}>
              {/* The total never gets a thumbnail, and deliberately gets no spacer
                  either: it stays flush with the 2px rule above it and the Checkout
                  button below, which both sit on the bill's left margin. Indenting
                  it to match the item names broke that shared edge and read as a
                  missing image. Screenshotted both ways before choosing. */}
              {!row.isTotal && <BillThumb label={row.label} />}
              <span className="bill-name">{row.label}</span>
              <span className="bill-leader" aria-hidden />
              <span className="bill-price">{row.price}</span>
            </div>
          ))}
        </div>
      )}

      {hasOrder && (
        <button className="bill-checkout" onClick={onCheckout}>
          Checkout
          <Arrow />
        </button>
      )}

      <div className="bill-foot" aria-hidden>
        <span>شكراً</span>
        <span>thank you</span>
      </div>
    </aside>
  );
}

// What the screen says after "Place order", per service. Matches the substance of
// the closings the agent speaks, because the guest hears one and reads the other at
// the same moment -- a single "sent to the kitchen" line contradicted two of three.
const PLACED_TEXT: Record<Service, string> = {
  dinein: "Thank you — take a seat and your order will be brought over.",
  pickup: "Thank you — it'll be ready at the counter shortly, come and collect it.",
  carpickup: "Thank you — it'll be ready shortly and we'll bring it out to your car.",
  delivery: "Thank you — a delivery partner will be assigned shortly and your order is on its way.",
};

function Checkout({
  rows,
  service,
  orderNo,
  onPlaced,
  onClose,
}: {
  rows: CartRow[];
  service: Service | null;
  orderNo: string | null;
  onPlaced: () => void;
  onClose: () => void;
}) {
  const [method, setMethod] = useState<string | null>(null);
  const [placed, setPlaced] = useState(false);
  const items = rows.filter((r) => !r.isTotal);
  const total = rows.find((r) => r.isTotal);
  const methods: [string, string][] = [
    ["card", "Card"],
    ["cash", "Cash"],
    ["wallet", "Wallet"],
  ];

  return (
    <div className="checkout-scrim" onClick={onClose}>
      <div
        className="checkout"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <button className="checkout-x" onClick={onClose} aria-label="Close">
          ×
        </button>

        {placed ? (
          <div className="checkout-done">
            <CheckMark />
            <h2 className="checkout-title">Order placed</h2>
            {/* The number is meaningful from here on -- this is the moment it exists
                and the thing the guest will read back. Same value as the bill. */}
            {orderNo && <p className="checkout-order-no">Order №&nbsp;{orderNo}</p>}
            <p className="checkout-done-text">
              {service ? PLACED_TEXT[service] : "Thank you — your order has been placed."}
            </p>
            <p className="checkout-demo">Demo only · no payment was taken</p>
            <button className="checkout-place" onClick={onClose}>
              Done
            </button>
          </div>
        ) : (
          <>
            <h2 className="checkout-title">Checkout</h2>
            <div className="checkout-summary">
              {items.map((r, i) => (
                <div key={i} className="checkout-line">
                  <span>{r.label}</span>
                  <span>{r.price}</span>
                </div>
              ))}
              {total && (
                <div className="checkout-line checkout-total">
                  <span>{total.label || "Total"}</span>
                  <span>{total.price}</span>
                </div>
              )}
            </div>

            <p className="checkout-pay-label">Payment method</p>
            <div className="checkout-methods">
              {methods.map(([id, label]) => (
                <button
                  key={id}
                  className={`pay ${method === id ? "pay-on" : ""}`}
                  onClick={() => setMethod(id)}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              className="checkout-place"
              disabled={!method}
              onClick={() => {
                // Mint the order number at the same moment the order is placed --
                // onPlaced is a no-op if one already exists (the cart is NOT cleared
                // on placement, so the guest can legitimately place twice).
                onPlaced();
                setPlaced(true);
              }}
            >
              Place order
            </button>
            <p className="checkout-demo">Demo only · no real payment is processed</p>
          </>
        )}
      </div>
    </div>
  );
}

function Arrow() {
  return (
    <svg width="22" height="12" viewBox="0 0 22 12" fill="none" aria-hidden>
      <path d="M1 6h19m0 0-5-5m5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function MicIcon({ muted }: { muted: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="9" y="2" width="6" height="12" rx="3" stroke="currentColor" strokeWidth="1.6" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      {muted && <path d="M4 3l16 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />}
    </svg>
  );
}

function PauseIcon({ paused }: { paused: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      {paused ? (
        <path d="M8 5l11 7-11 7V5z" fill="currentColor" />
      ) : (
        <path d="M7 4h3v16H7zM14 4h3v16h-3z" fill="currentColor" />
      )}
    </svg>
  );
}

function MenuGlyph() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

function ForkKnife() {
  return (
    <svg className="dish-thumb-glyph" width="48" height="48" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M7 2v8m0 0a2 2 0 0 0 2-2V2M7 10v12M5 2v6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M17 2c-1.5 0-2.5 2-2.5 5s1 4 2.5 4 2.5-1 2.5-4-1-5-2.5-5zM17 11v11" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

function CheckMark() {
  return (
    <svg className="checkout-check" width="56" height="56" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.4" />
      <path d="M7.5 12.5l3 3 6-6.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}