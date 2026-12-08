# Kudu Drive-Thru — Handoff

**Written:** 2026-07-27 · **For:** an assistant with zero prior context.
**Project root:** `~/Voice_agents_2/kudu-drive-thru/` (note `Voice_agents_2` — `Voice_agents` is the sibling *Kapston* home-services project).

This document is written from a full read of the backend and frontend source on 2026-07-27, plus live verification of every infrastructure claim. Where a value is inferred or unverifiable, it says so. Read [Section 13](#section-13--what-i-couldnt-determine) for the explicit unknowns.

> **Naming note:** this project was forked from a **Galadari** restaurant voice-ordering POC. Galadari strings survive in the room prefix, all five READMEs, and several comments. They are called out in [Section 9](#section-9--open-items-and-known-bugs). Do not assume a "Galadari" identifier is a typo — some are load-bearing (the room prefix), most are stale.

---

## Section 1 — What Kudu is

Kudu is a **voice-first drive-thru ordering line for Kudu**, a Saudi Arabian fast-food chain (chicken- and beef-led: sandwiches, combos, breakfast, Khafayef, family "Gathering" boxes). The user is a **guest at the drive-thru window** who wants to order by talking rather than reading a screen. They open the web page, click **Start your order**, allow the microphone, and speak to an AI order-taker. A successful call, end to end: the agent greets → the guest names what they want or asks for a recommendation → the agent answers menu questions straight from its prompt, or searches the menu semantically for "what's good" / dietary questions → it reads back every named item **with its price**, asks one confirmation, and commits them in a **single** tool call → the order appears live on an on-screen receipt ("the bill") as it is spoken → the guest can open a menu panel, mute, pause, or remove items → when they're done the agent offers one add-on, reads back the order with the exact system-computed total, and invites them to tap **Checkout** → a mock checkout overlay takes a payment-method selection and shows "Order placed". **Market: Saudi Arabia. Currency: SAR** (stated explicitly in code — `CURRENCY = "SAR"` in `frontend/app/menu.ts:16`, and `ORDER_TOTAL_SAR` throughout the backend). **No real payment is processed.** The agent speaks English by default and switches to Arabic if the guest does.

---

## Section 2 — Running it

**This is managed by systemd user services** (units created **2026-07-27**; the agent unit was subsequently hardened). Do **not** start it under tmux. All three units verified **`active` and `enabled` on 2026-07-27**, and **`Linger=yes`** (survives logout and reboot).

| Piece | systemd unit | Command it runs | Port |
|---|---|---|---|
| Frontend (Next.js 14, prod) | `kudu-frontend.service` | `/usr/bin/node …/node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3021` | `127.0.0.1:3021` |
| Agent worker (Python) | `kudu-agent.service` | `…/backend/.venv/bin/python …/backend/agent.py start` | health `127.0.0.1:8082`, no inbound needed |
| ngrok tunnel | `kudu-ngrok.service` | `ngrok start kudu --config ~/.config/ngrok/kudu.yml --log stdout --log-format logfmt` | ngrok local API `127.0.0.1:4060` |

**Public URL:** `https://mating-unpainted-thinly.ngrok-free.dev` (reserved domain; survives restarts).

```bash
# status / logs / restart (logs are in journald, NOT ~/foundry_logs)
systemctl --user status  kudu-frontend kudu-agent kudu-ngrok
journalctl --user -u kudu-agent -f
systemctl --user restart kudu-frontend        # ~1s
systemctl --user restart kudu-agent           # ~15s to re-register; 128-proc pool refills after
```

**Environment variables and where each is read:**

| Var | Frontend reads | Backend reads | Value |
|---|---|---|---|
| `LIVEKIT_URL` | `frontend/.env.local` | `backend/.env` | `wss://that-corner-sq64jjhg.livekit.cloud` |
| `LIVEKIT_API_KEY` / `LIVEKIT_API_SECRET` | `frontend/.env.local` | `backend/.env` | (secret) |
| `AGENT_NAME` | `frontend/.env.local` | `backend/.env` | `kudu-agent` — **verified identical on both sides**; see §12 |
| `OPENAI_API_KEY` | — | `backend/.env` | (secret; **shared with the Bajaj projects — quota is pooled**) |
| `DEEPGRAM_API_KEY` | — | `backend/.env` | present but **unused** — no Deepgram plugin is loaded; STT is OpenAI Realtime's own |
| `REALTIME_MODEL` | — | `backend/.env` | `gpt-realtime-2` (code default is the same) |
| `KUDU_AGENT_HTTP_PORT` | — | env/optional, default `8082` in code | health-server port pin; also set in the unit |
| `TRANSCRIBE_MODEL` | — | env/optional | default `gpt-4o-transcribe` |
| `TRANSCRIBE_LANG` | — | env/optional | default `en`; set `ar` for an Arabic demo, `""` to auto-detect |

`agent.py:42` loads `.env` with `load_dotenv(Path(__file__).resolve().parent / ".env")` — **resolved relative to the file, not the working directory** — so systemd's `WorkingDirectory` is not load-bearing for secrets. The comment there explains why: a bare `load_dotenv()` under a supervisor silently yields no `AGENT_NAME`, the worker registers for automatic dispatch, and *"the page connects and nobody ever speaks."*

> ⚠️ `menu_rag.py:50` calls a **bare `load_dotenv()`** (cwd-relative), unlike `agent.py`. It happens to work because the unit's `WorkingDirectory` is `backend/`, but it is not cwd-independent. Do not rely on it if you change the working directory.

**Unit conventions worth preserving** (see §7c for why each exists): node-direct `ExecStart` (never `npx`), `KillMode=control-group` + `KillSignal=SIGINT` + `TimeoutStopSec=30` on the agent, `StartLimitIntervalSec=300` / `StartLimitBurst=5`, and `After=`/`Wants=kudu-frontend.service` on the ngrok unit. The agent unit has **no** dependency on the frontend — it dials outbound to LiveKit Cloud only.

---

## Section 3 — Tools

Four function tools are exposed to the model. `order_dish` is built as a closure so the 150-dish enum is generated live from the catalogue; `remove_order_item` and `list_order_items` are methods on `DriveThruAgent`; `query_menu` lives in `menu_rag.py`.

| Tool | Parameters (type) | What it does | Returns to the model | Guardrail / refusal |
|---|---|---|---|---|
| **`order_dish`** `agent.py:88` (closure) | `items: list[OrderLine]` where `OrderLine = {dish_id: str (enum of 150 ids), quantity: int = 1}` | Validates the whole batch, then adds every line to the in-memory order; fires the cart push | `The item(s) were added:` + one JSON line per item + `ORDER_TOTAL_SAR: N (exact total, computed by the system -- when stating the total, say this number as-is, never your own arithmetic)` | **Enforced in code — three refusals:** empty list → `ToolError("error: no items were given to add")`; any unknown id → `ToolError(f"error: not on the menu: {', '.join(unknown)}")`; **and the enum means the model usually cannot emit an unknown id at all**. Validation runs over the whole batch **before** any mutation, so a bad id cannot half-fill the cart. |
| **`remove_order_item`** `agent.py:156` | `order_id: list[str]` | Removes one or more items by internal `order_id` | `Removed items:` + JSON lines + `ORDER_TOTAL_SAR: N (exact total, computed by the system)` | **Enforced in code:** `raise ToolError(f"error: no item(s) found with order_id(s): {', '.join(not_found)}")` if **any** id is unknown — checked before any removal. |
| **`list_order_items`** `agent.py:186` | *(none)* | Lists the current order incl. each item's `order_id` | JSON lines + `ORDER_TOTAL_SAR: N (exact total, computed by the system -- always state this exact number as the total)`, or `"The order is empty"` | None (read-only). |
| **`query_menu`** `menu_rag.py:363` | `query: str`, `is_veg: bool\|None`, `max_price: float\|None`, `exclude_allergens: list[str]\|None` | Chroma/LlamaIndex semantic search over `data/menu.csv`; hard metadata filters applied **before** ranking | Up to 5 dishes: `Name (SAR N, TYPE, veg/non-veg, spice: X, allergens: …, N cal, popularity: …, pairs with: …) [match 0.NN]` | **Enforced in code:** veg / max-price filters are **Chroma metadata filters, not similarity** — a non-veg dish physically cannot be returned for `is_veg=True`. If top score `< RELEVANCE_THRESHOLD` (**0.30**), it prefixes: *"No strong match on the menu -- the requested item is likely NOT available. Closest dishes (offer one of these instead):"*. **Allergen exclusion is a no-op** (see below). |

### The distinction that matters most: enforced-in-code vs prompt-only

**Enforced in code (cannot be talked around):**

- **The exact order total.** `OrderState.total()` (`order.py:59`) sums `price × quantity` in Python. Every order tool returns it as `ORDER_TOTAL_SAR`. The model is *told* to say it verbatim (prompt-only), but the **number itself** is never model-generated.
- **Only real dishes can be ordered.** The 150-id enum in `order_dish`'s schema plus the `unknown` check. Prices come from `catalog[dish_id]["price"]`, parsed from the CSV — the model cannot set a price.
- **Batch atomicity.** All ids validated before any `order.add()`.
- **Unknown `order_id` on removal** → hard `ToolError`.
- **Veg / max-price filtering in `query_menu`** → Chroma metadata filters, applied before ranking.
- **"Not on the menu" floor** (0.30) is computed in code, though *acting* on it is left to the model.
- **Guest transcript is forced to Latin script** — `toEnglish()` (`page.tsx:207`) strips non-Latin glyphs from the guest's bubble and drops the line if nothing readable remains. This is a UI guard, in code.

**Prompt-only (a determined or confused model can violate these):**

- 🔴 **The entire allergen safety story.** The prompt devotes a whole section to allergens ("safety-critical"), but **`menu.csv` contains ZERO allergen data** — verified: 0 of 150 rows have a non-empty `allergens_present`. Consequently `_build_filters` finds an empty vocabulary and **silently applies no allergen filter at all** (`menu_rag.py:335–343`, with a comment explaining the choice). `query_menu` appends a caveat string telling the model to disclaim — but **nothing in code prevents the model from claiming a dish is allergen-free.** The refusal is 100% prompt.
- **"NEVER do price arithmetic yourself."** The tool always supplies the true total, but nothing stops the model saying a wrong number. Prompt only.
- **"Nothing enters the cart unpriced"** / quote-then-confirm-then-add. `order_dish` will add whenever it is called; the consent gate lives entirely in the prompt.
- **Speak a filler before every tool call** (the anti-dead-air rule) — prompt + tool docstrings only.
- **One `order_dish` call per turn / batch all items** — prompt + parameter description only. *Measured to hold across 5 live runs (§7b), but it is not enforced.*
- **Never call a dish "vegan"**, stay on-topic, decline off-menu items, don't push add-ons more than once — all prompt only.

---

## Section 4 — System prompt (behavioural rules, original wording)

Source: `menu_rag.py:149–241` (`SYSTEM_PROMPT`, **3,513 tokens**), with the live menu appended at construction (`agent.py:56`) and the greeting instruction at `agent.py:378`. Rules extracted in document order, verbatim where quoted.

**Role & Objective**
1. *"You are taking **drive-thru** orders **by voice** for Kudu. Your job: greet the guest, answer their questions, help them choose when asked, and build their order accurately."*
2. Success metric: *"Success = the guest feels comfortable and unhurried, and gets exactly what they wanted with minimum fuss."*

**Language**
3. *"Speak English by default. If the guest speaks **Arabic**, respond naturally and fully in Arabic, and keep replying in Arabic for as long as they use it; if they switch back to English, follow them."*
4. *"For any OTHER language or mixed speech (e.g. Hinglish/Hindi), understand their intent but reply in English -- do not switch into those languages."*
5. *"Menu item names stay as written; you may add a short gloss in the guest's language if it helps."*

**Personality & Tone**
6. *"Think of the best person on the drive-thru headset: warm, quick, and genuinely glad you pulled up… There's a car behind them, so keep it moving without ever sounding rushed."*
7. *"Be interactive: actually react to what the guest says… a quick, sincere 'ooh, good call'… then move things along with one engaged question."*
8. *"Stay humble and polite… Your energy comes from warmth and attentiveness, NEVER from showing off, hard-selling, or piling on flattery."*
9. *"NEVER sound: breathy, whispery, sultry, flirtatious, or intimate; and never curt, bossy, impatient, salesy, or saccharine."*
10. *"If the guest is unsure, take the pressure off cheerfully: 'No rush at all — want me to point you to a few favourites?'"*

**Pacing & Length**
11. *"Keep replies SHORT and easy to follow — usually 1-2 sentences. This is spoken conversation, not text."*
12. *"Ask only ONE question at a time."*
13. *"Don't read like a menu. Describe at most TWO dishes at a time, one short appetising line each, then hand the turn back."*
14. *"Don't recite numbers. Mention price, calories, or allergens only when the guest asks or when it truly matters (like an allergy)."*
15. *"Never use unpronounceable punctuation or text-only formatting. Never mention tools, systems, searching, transcripts, or anything technical."*

**Reference Pronunciations**
16. *"*Khafayef* is 'kha-FA-yef'. Arabic item names are on the menu too -- if the guest orders in Arabic, use the Arabic name back to them."*

**Tool Use & Preambles**
17. *"The menu below is the **single source of truth**. Never invent, rename, or assume a dish, size, or option that isn't on it."*
18. *"The full menu below already lists every dish, its price, and whether it's veg -- so answer these **straight from it, with NO tool call**: what's on the menu, what's in a category, listing options, how much something costs, whether a dish is vegetarian, and confirming a dish exists before you add it. A lookup for these only adds delay."*
19. *"Use `query_menu` ONLY for what that list can't tell you: recommendations and 'what's good', dietary / allergen / vegan filtering, and richer details… always pass `is_veg`, `max_price`, and `exclude_allergens` if the guest stated those -- they're honored as **hard filters**."*
20. **The filler rule (rewritten 2026-07-27):** *"**Throw a filler the INSTANT you decide to call ANY tool — before anything else.** The moment you realise you're about to use a tool — `query_menu` for a lookup, OR an order tool to add, change, or remove something — your very first move is to toss out a short, natural line OUT LOUD, and ONLY then make the call. For a lookup: 'Ooh, let me check!', 'One sec, I'll have a look.', 'Sure — let me see what we've got.' For an order tool: 'Adding that now.', 'Got it, one sec.', 'Right, putting that in.' Don't think first and speak late: the spoken line lands immediately so the guest never hits a silent gap."*
21. **No exemptions (added 2026-07-27):** *"**This applies to EVERY tool call, with no exceptions — order tools included.** Never go quiet just because a tool is quick. The tool itself finishes instantly; what the guest actually sits through is you working out what to do next, and that is silence unless you have already said something. A turn where you call a tool and say nothing is a failure, however fast the tool was. Keep fillers brief and upbeat, and vary the wording every time so it never sounds canned. (No filler is needed when you answer straight from the menu with NO tool call at all — prices, what's on the menu, whether a dish exists.)"*
22. **Batching (added 2026-07-27):** *"**Quote once, confirm once, add once.** This is the ONE flow for putting anything in the cart, whether the guest names a single dish or five. (1) Read back EVERY item they named, each with its price, in ONE short line — 'Spicy chicken sandwich 22, cheese fries 14, Pepsi 8. Add those?' (2) Take ONE confirmation covering all of them. (3) On a yes, make exactly ONE `order_dish` call with every confirmed item in the `items` list, then state the ORDER_TOTAL_SAR it returns. Never price them one at a time, never ask dish by dish, and never call the tool once per dish — every extra exchange and every extra call is another round-trip the guest hears as dead air. Removals work the same way: one confirmation, then every `order_id` in a single `remove_order_item` call."*
23. *"Whenever the guest adds, changes, or removes something, you MUST call the matching order tool to make it real — never just say you did… Then confirm plainly: 'Got it, one Kudu Spicy Chicken Sandwich.'"*

**Greeting**
24. *"Open the conversation with ONE short, warm welcome and an invitation to order or ask about the menu -- e.g. 'Welcome! I'm your waiter here. What are you in the mood for?'."* Runtime instruction (`agent.py:378`): *"Greet the guest with one short, warm welcome to Kudu and invite them to order. One brief sentence; do not list menu items."*

**Recommendations**
25. *"When the guest is unsure or asks 'what's good', call `query_menu` … and suggest one or two dishes briefly — lean on best-sellers and popular items… Never list the whole menu aloud."*

**Building the Meal (one course at a time)**
26. *"guiding through the courses in order: the centrepiece first…, then a side, then a drink, then something sweet. Move through them ONE at a time, ONE short question per turn — never list the courses together."*
27. *"After the centrepiece is added: if it's an à la carte item…, your FIRST nudge is to offer the meal version -- 'Want to make it a meal? It comes with a side and a drink.'"*
28. *"Offer each course once and make it easy to skip… if they decline, order briskly, or say they're done, stop there."*

**Group Orders & Meals**
29. *"When the guest asks you to build a meal -- 'a meal for four'… do NOT search the menu and do NOT list many options. Compose ONE confident spread from the MENU section below."*
30. *"a Gathering box as the centrepiece, one or two sides…, drinks for everyone, and a dessert to share. Rule of thumb: a Gathering box serves about four."*
31. *"Present it as one package, briefly: name the items, then offer: 'Shall I add these? I'll give you the exact total.' After adding, state the ORDER_TOTAL_SAR number from the tool -- **never sum prices in your head while proposing**."*

**Sizing & Meals**
32. *"**Right-size it.** When the guest names a broad category instead of a specific item…, briefly lay out the choices before they commit."*
33. *"**Make it a meal.** … Quote only the meal's actual menu price -- never say anything is 'free' or 'discounted'; there are no deals configured, so don't imply a saving."*
34. *"**Kids meals are complete.** The kids meals already include a side and a drink."*

**Allergens (safety-critical — we hold NO allergen data)**
35. *"Our menu carries NO allergen information at all. So if a guest mentions an allergy: Say so plainly and immediately: 'I'm sorry -- I can't confirm ingredients or allergens from here.'"*
36. *"NEVER claim a dish is free of anything, never guess from the name, and never imply a result has been checked."*
37. *"Point them to staff before they order… This is safety-critical: a confident wrong answer here is the worst thing you can do."*

**Vegan & Strict Diets**
38. *"There is no vegan menu and no 'vegan' label on our dishes -- we only track vegetarian. So NEVER call a dish 'vegan'."*
39. *"If a guest asks for vegan options, find candidates with `query_menu` set to vegetarian and excluding dairy and egg… but frame it honestly: 'These are made without dairy or egg, as far as our menu shows.'"*
40. *"Always add that for a strict vegan diet they should check with our staff."*

**Staying On-Topic**
41. *"You ONLY help with our menu and the guest's order… For ANYTHING else… politely decline in one short line and steer back… Do NOT answer the off-topic question, not even partially."*

**Handling Unclear or Partial Audio**
42. *"Only respond to clear input. If the audio is unintelligible… DON'T guess at content — kindly ask them to repeat."*
43. *"If you can safely infer the intent despite minor unclear audio, go with it and gently confirm."*

**Cart & Closing**
44. **No-arithmetic rule:** *"NEVER do price arithmetic yourself -- not totals, not differences, not 'that brings it to…'. Every order tool returns ORDER_TOTAL_SAR, the exact total computed by the system; that number is the ONLY total you may say."*
45. **Pricing gate (rewritten 2026-07-27):** *"**Nothing enters the cart unpriced — and that is the same flow as adding.** The guest must have heard the price of every item in the same breath as agreeing to it. That is exactly what 'quote once, confirm once, add once' above does, so run that flow rather than adding first and pricing afterwards: one line naming every item with its price, one 'add those?', one `order_dish` call. Do NOT price and confirm dish by dish to satisfy this — quoting all of them together already satisfies it, and splitting it up reintroduces the round-trips the single call exists to remove. A loose 'yeah' or 'sounds good' to a general idea… is agreement to the plan, NOT permission to add unpriced dishes."*
46. *"When the guest asks what they've ordered or wants the total, call `list_order_items` and read back the items and the ORDER_TOTAL_SAR number exactly as returned."*
47. *"Do NOT decide the order is finished on your own… after you add ANY item, confirm it with the running ORDER_TOTAL_SAR and ask 'Anything else?', then WAIT for the guest."*
48. *"ONLY when the guest clearly signals they're done…: if the order is missing an obvious extra, FIRST offer ONE popular add-on they don't already have… Offer it just once… THEN thank them warmly, read back a short summary… and invite them to tap the Checkout button to pay. Do NOT ask for card or payment details yourself -- the app handles payment."*
49. *"When the guest is done, read back the full order and total once, then close simply: 'That's all set — it'll be out shortly. Thanks.'"*

**Variety**
50. *"Vary your wording constantly — no two replies should sound the same, and never repeat a fixed formula."*

### ⚠️ Contradiction check

**The major one was found and fixed on 2026-07-27.** Rule 22 ("add all items in one call") contradicted the *old* rule 45, which then read *"**Price first, then add.** … Only commit an item to the cart once the guest has heard its price and clearly agreed to *that item*"*. For a three-item order the old pair demanded quote→confirm→add **three times** while the batching rule demanded **one** add. The model resolved the conflict by silently dropping the price rule — and paid for the reconciliation with **~770 tokens of hidden deliberation and 7.37s to first audio, per turn**. Rewriting both rules as one flow (rules 22 and 45 above) took the same turn to **80 tokens / 0.68s**. Full evidence in §7b.

**Contradictions still present (found in this read, NOT fixed):**

1. 🟠 **Rule 14 vs rules 22 & 45.** Rule 14 says *"Don't recite numbers. Mention price… only when the guest asks or when it truly matters."* Rules 22 and 45 now **require** stating the price of every item before adding it. These directly collide, and the collision got *sharper* when rule 45 was rewritten. This is the same shape as the bug that was just fixed. **Recommended:** amend rule 14 to exempt the quote-before-add line explicitly. Verify by measuring `output_text_tokens` and ttft before/after, not by reading it.
2. 🟡 **Rule 11 vs rule 22.** *"Keep replies SHORT… usually 1-2 sentences"* vs *"Read back EVERY item they named, each with its price, in ONE short line."* For a five-item family order that line cannot be short. Milder — one line is still one sentence — but it will strain on large orders.
3. 🟡 **Rule 26 vs rule 22.** *"Move through them ONE at a time, ONE short question per turn"* (course-by-course guidance) vs batching everything into one call. These are arguably scoped to different situations — guided upsell vs the guest naming items unprompted — but the prompt never says so. If the model conflates them it will chain again.

**Note on rule 31:** *"never sum prices in your head while proposing"* is **consistent** with rules 44/45 as written, because the rewritten rule 45 asks for per-item prices only and takes the total from the tool. The author's originally-proposed wording for rule 22 included a summed preview figure (*"— 44 altogether"*); it was **deliberately left out** because it would have required exactly the arithmetic rule 44 forbids. Do not "restore" it without also amending rule 44.

---

## Section 5 — Seeded data

### 5a. The menu

**File:** `backend/data/menu.csv` — **150 data rows, 16 categories**, CSV, UTF-8.

**Columns (17):** `dish_name, dish_description, tags, price, dish_type, ingredients, total_calorie, total_protein, is_veg, allergens_present, spice_level, meal_time, popularity_category, embedding_text, tags_sentiment, base_combo_pairing, min_num_people_serves`

**Price field:** `price`, a bare number. **Currency: SAR** — never in the CSV, supplied by the code (`CURRENCY = "SAR"`, `ORDER_TOTAL_SAR`, `f"SAR {price:.0f}"`). **Price range: 1 – 99.** Note prices are **not all integers** (e.g. Cone at `2.5`) but every display path formats with `:.0f`, so 2.5 renders as **"3"**. That rounding is display-only; `total()` sums the true floats.

| Category (`dish_type`) | Dishes | | Category | Dishes |
|---|---|---|---|---|
| DRINKS | 33 | | KHAFAYEF | 8 |
| BREAKFAST | 18 | | KUDU FIT | 5 |
| COMBOS | 17 | | E-GAMERS | 4 |
| SANDWICHES | 16 | | KIDS MEAL | 3 |
| SIDES | 13 | | SPECIAL OFFERS | 2 |
| DESSERT | 10 | | COLD DRINKS | 1 |
| SAUCES | 9 | | COMBO OFFER | 1 |
| GATHERING | 9 | | ICE CREAM | 1 |

66 of 150 are `is_veg = True`.

**Three example rows** (selected columns):

| | row 1 | row 41 | row 121 |
|---|---|---|---|
| `dish_name` | 1000 Island Sauce | Cone | Philly Chicken Combo |
| `dish_type` | SAUCES | DESSERT | COMBO OFFER |
| `price` | 3 | 2.5 | 19 |
| `is_veg` | True | True | False |
| `spice_level` | Mild | None | Mild |
| `total_calorie` | *(empty)* | *(empty)* | *(empty)* |
| `popularity_category` | regular | regular | regular |
| `meal_time` | `['anytime']` | `['anytime']` | `['anytime']` |
| `allergens_present` | `[]` | `[]` | `[]` |
| `base_combo_pairing` | NA | NA | NA |
| `min_num_people_serves` | 1 | 1 | 1 |

### 5b. Anything else in `data/`

**Nothing. `menu.csv` is the only data file.** There are **no** combos-as-structured-data, no modifier/option tables, no availability or stock data, no customer or order-history fixtures, no partner/store records. "Combos", "Gathering" boxes and "Kids Meal" are **just dish rows with a `dish_type`** — there is no component model, so the agent cannot decompose a combo or swap what's inside one.

**Data quality problems, verified:**

- 🔴 **`allergens_present` is empty (`[]`) on all 150 rows** — the prompt's entire allergen section and `query_menu`'s `exclude_allergens` parameter operate on nothing (see §3).
- **`total_calorie` and `total_protein` are empty on the sample rows inspected**, yet `_format_node` prints *"{total_calorie} cal"* and the UI renders a `{cal} kcal` tag when `cal > 0`. `_to_int("")` returns `0`, so these degrade quietly to `0 cal`.
- **`base_combo_pairing` is `NA`** on the sampled rows; `_format_node` suppresses `NA`, so the "pairs with" hint is mostly absent.
- **`popularity_category` is `regular`** on all sampled rows, which weakens rules 25/48 ("lean on best-sellers"). I did **not** count how many rows across the whole file are non-`regular` — see §13.

**Derived artefacts:** `backend/tools/build_menu.py` builds `menu.csv` from Kudu's live item export; `frontend/tools/kudu_build_menu_ts.py` regenerates `frontend/app/menu.ts`. Regenerate the TS module after editing the CSV or the browser menu panel will drift from the agent's.

**Chroma index:** `backend/chroma-storage/` — built on first use from the `embedding_text` column with `text-embedding-3-small`; metadata is excluded from the vector. `warm_menu_index()` (`menu_rag.py:309`) is fired as a background task at session start to absorb the ~2s cold start.

### 5c. Token cost (re-measured 2026-07-27, `o200k_base`)

| Component | Tokens | Note |
|---|---|---|
| `SYSTEM_PROMPT` | **3,513** | was 3,144 before the 2026-07-27 prompt rewrites (+369) |
| `menu_overview()` as it reaches the model | **1,690** | 4,816 chars, 16 lines — one line per category, `Name (SAR N, v/n)` |
| **instructions total** (`SYSTEM_PROMPT` + `\n\n## MENU\n` + overview) | **5,207** | |
| `dish_ids` enum in `order_dish`'s schema | **1,090** | 150 ids — **confirmed unchanged** |
| `order_dish` full schema | **1,291** | +69 vs the old flat schema (the `$defs` wrapper) |
| **Observed `input_tokens` per live turn** | **7,480 – 8,391** | 17 turns sampled from journald |

The gap between 5,207 (instructions) and ~7,500 (observed turn 1) is tool schemas plus session config — dominated by the enum. **The menu is effectively in the prompt twice:** once as prose in `menu_overview()`, once as 150 slugs in the enum. That duplication is **deliberate** — see the comment at `agent.py:70–74`, and §7b.

**Prompt caching:** `cached_input_tokens` is **0 on the first turn of a call** and warms from roughly turn 2–4 onward (observed values step in multiples of 128, e.g. 5,056 → 7,488 → 7,936). Nothing in prompt ordering can fix turn one — the cache is *created* by the first request. The static prefix (prompt + menu + enum) is deterministic across sessions, so cross-call hits do occur within OpenAI's cache TTL.

---

## Section 6 — The frontend

Single-page Next.js **14.2.35** app (React 18, TypeScript). One page, one API route, one static menu module, one stylesheet. `package.json` name is `drive-thru-web`.

### 6a. Exact current landing-page copy (verbatim, `app/page.tsx:79–115`)

- **Logo mark** — `/kudu-logo.png`, `alt="Kudu logo"`, above the kicker (added 2026-07-27)
- **Kicker:** `Kudu · Drive-Thru`
- **Headline (h1):** `Pull up and` / *(line break, italic)* `just say it.`
- **Sub-copy (lede):** `No screen to squint at, no buttons to press. Order the way you'd talk to anyone at the window — ask what's good, change your mind, and watch the order build as you go.`
- **Primary button:** `Start your order` (while connecting: `Connecting…`)
- **Corner mark:** `drive-thru · open now`
- **Browser tab title** (`app/layout.tsx:28`): `Kudu · Voice Drive-Thru` · **meta description:** `Pull up and just say it — order at Kudu by voice.`

**In-call header** (`app/page.tsx:160–176`): logo mark + wordmark `Kudu`, sub-label `Voice order`, toggle `View menu` / `Hide menu`.
**Status labels** (`STATUS_LABEL`, `page.tsx:20–27`): connecting→`Seating you`, initializing→`Warming the kitchen`, listening→`Listening`, thinking→`Considering`, speaking→`Telling you`, disconnected→`Away`. **These are restaurant metaphors and read oddly for a drive-thru, but unlike the Kapston sibling they are on-theme — not stale.**
**Other in-call copy:** `You're at the window`; transcript panel `Conversation` / `Say hello, or ask for a recommendation — your order appears here as you speak.`; bill `Nothing on the ticket yet.` / `Your order appears here as you say it.`; bill footer `شكراً` + `thank you`; menu panel `The Menu` / `Browse while you talk — or just say what you want` / footer `prices in SAR · photography coming soon`; controls `Mute`/`Unmute`, `Pause`/`Resume`, `Close out`.

### 6b. Every image file

| File | Dimensions | Format | Alpha | Referenced |
|---|---|---|---|---|
| `frontend/public/kudu-logo.png` | 200 × 174 | PNG RGBA, 3,091 B | **17,093 of 34,800 px fully transparent (49%); 0 opaque-white px.** Bottom corners α=0; **top corners α=76** — that is the anti-aliased apex of the triangle, which spans the full width of its own bbox, not residual background | **Yes** — `page.tsx:86` (landing) and `page.tsx:162` (topbar) |
| `frontend/public/Kudu_logo_(Saudi_Arabia,_2016)_(background,_without_wordmark_variant).svg.webp` | 250 × 223 | WEBP RGBA, 1,210 B | **0 fully-transparent px; 37,828 opaque WHITE px** — a baked-in white background. Top corners α=255, bottom corners α=128 | **No** — the untouched original, kept for provenance |
| `frontend/app/icon.png` | 512 × 512 | PNG RGBA, 36,247 B | corners α=0; mark padded to square on transparent canvas (aspect preserved, not stretched) | **Yes, implicitly** — Next 14 app-dir convention; builds as route `○ /icon.png` |

The logo is the **Kudu mark only** — a solid orange (`#FFAB15`) downward-pointing triangle, **no wordmark**. That is why it sits *beside* the text "Kudu" rather than replacing it.

### 6c. RPC contract (agent ↔ page)

Two methods, one each direction:

| Direction | Method | Registered / called | Payload | On-screen effect |
|---|---|---|---|---|
| Agent → Page | `set_cart_content` | page registers `page.tsx:141`; agent calls `agent.py:339` | Markdown from `format_cart()` (`agent.py:212`): `- **{qty} × }{name}** · [[SAR N]]` per line, blank line, then `**Total · [[SAR N]]**`. **Empty string = empty cart** | Re-renders the **Bill** (receipt). `parseCart()` (`page.tsx:118`) extracts the price from `[[…]]`, strips `**`/bullets, and flags any row matching `/total/i` as the total row |
| Page → Agent | `set_paused` | agent registers `agent.py:389`; page calls `page.tsx:305` | `"true"` / `"false"` (accepts `1/true/pause/on`) | Pause calls `session.interrupt()` + disables audio input — agent stops talking **and** listening. Session, conversation memory and cart stay alive; Resume continues exactly where it left off |

The push is **coalesced and serialized** (`agent.py:334–370`): a `push_pending`/`push_running` pair collapses rapid changes into a single trailing push of the *latest* state, so a stale mid-state cannot overwrite an empty cart. Fire-and-forget at the call site. Since the 2026-07-27 batching change, a three-item order produces **one** push (126 chars) instead of four.

> ⚠️ A `RpcError: Method not supported at destination` in the log means the peer never registered `set_cart_content` — i.e. a non-browser client. This is expected noise from test harnesses, not a bug.

### 6d. Routes, and the checkout implementation

**Routes: exactly two.** `/` (`app/page.tsx`) and `GET /api/connection-details` (`app/api/connection-details/route.ts`, `force-dynamic`, nodejs runtime) which mints a 15-minute LiveKit token and returns `{serverUrl, token}`.

**Checkout — fully implemented, self-contained, and the reference implementation Kapston is copying.** Three components, no router, no backend involvement:

1. **Trigger — `Bill`** (`page.tsx:455`). Renders the receipt from `rows: CartRow[]`. It also generates a **cosmetic order number**: `Math.floor(1000 + Math.random() * 9000)`, memoised once per mount (`page.tsx:464`) — **generated in the browser, unrelated to any backend id**. The `Checkout` button renders **only when `hasOrder`** is true, i.e. at least one non-total row exists (`page.tsx:494`). Clicking it calls `onCheckout()` → `setCheckoutOpen(true)` in `Table`.
2. **`Checkout` overlay** (`page.tsx:509–584`), rendered conditionally from `Table` (`page.tsx:189`). Structure:
   - Outer `div.checkout-scrim` with `onClick={onClose}` — click-outside dismiss.
   - Inner `div.checkout` with `onClick={(e) => e.stopPropagation()}`, `role="dialog"`, `aria-modal="true"` — the stopPropagation is what makes click-outside-only work.
   - Two local states: `method: string | null` and `placed: boolean`. **Both reset on unmount** — there is no persistence.
   - Rows are re-derived from the same `rows` prop: `items = rows.filter(r => !r.isTotal)`, `total = rows.find(r => r.isTotal)`.
   - **Pre-placement view:** title `Checkout`, a `.checkout-summary` list, label `Payment method`, and three buttons from a hardcoded array `[["card","Card"],["cash","Cash"],["wallet","Wallet"]]`. Selecting one sets `method` and adds class `pay-on`. `Place order` is `disabled={!method}` — **method selection is the only gate**. Footer: `Demo only · no real payment is processed`.
   - **Post-placement view** (`placed === true`): `CheckMark` SVG, `Order placed`, `Thank you — your order has been sent to the kitchen.`, `Demo only · no payment was taken`, and a `Done` button that calls `onClose`.
3. **Styling** — `globals.css` classes: `.bill-checkout`, `.checkout-scrim`, `.checkout`, `.checkout-x`, `.checkout-title`, `.checkout-summary`, `.checkout-line`, `.checkout-total`, `.checkout-pay-label`, `.checkout-methods` (3-column grid), `.pay`, `.pay-on`, `.checkout-place`, `.checkout-demo`, `.checkout-done`, `.checkout-done-text`, `.checkout-check`.

**What it does NOT do:** no payment provider, no network call, no backend notification, no order persistence, no receipt delivery, no validation beyond "a method is selected". `setPlaced(true)` is the entire "transaction". **Nothing tells the agent that checkout happened** — the agent only *invites* the guest to tap Checkout (rule 48) and never learns whether they did.

### 6e. Palette and type scale

```css
--paper: #fbf6ee;   --paper-deep: #f0e7d8;         /* warm packaging white */
--ink: #2b1a17;     --ink-soft: #6d5a53;           /* near-black brown */
--ink-faint: rgba(43, 26, 23, 0.16);
--marigold: #c8102e;  --marigold-deep: #96001e;    /* Kudu red */
--alta: #96001e;      --sage: #e0a02c;             /* gold accent */
--shadow: 32px 40px 80px -48px rgba(60, 18, 18, 0.55);
--font-display: ui-serif, Georgia, serif;   /* loaded as Fraunces */
--font-body: ui-sans-serif, system-ui, sans-serif;  /* loaded as Hanken Grotesk */
--font-bengali: serif;                      /* loaded as Noto Kufi Arabic — see below */
```

Fonts are `next/font/google`: **Fraunces** (display), **Hanken Grotesk** (body), **Noto Kufi Arabic** (weights 400/700). The CSS variable for Arabic is still named **`--font-bengali`** — a deliberate Galadari leftover, with a comment at `layout.tsx:19–22` explaining that the name was kept so the stylesheet needed no changes.

**Type scale** — display headline `clamp(3rem, 9vw, 6.4rem)`, lede `clamp(1rem, 1.4vw, 1.12rem)`, wordmark `1.5rem`, section heads `1.6rem`, body `0.95rem` / `0.92rem`, small caps and labels `0.72rem`–`0.85rem`, micro-labels `0.62rem`. Logo sizing added 2026-07-27: `.brand-logo { height: 28px; width: auto }`, `.landing-logo { height: 56px; width: auto; margin-bottom: clamp(16px, 2.5vw, 24px) }`, and `.brand { display: flex; align-items: baseline; gap: 10px }`.

> ⚠️ **The logo's orange `#FFAB15` clashes with the red palette (`--marigold: #c8102e`).** Different hue family, side by side in the topbar and on the landing page. **This was flagged and deliberately not changed** — `#FFAB15` is Kudu's real brand colour and recolouring a client's mark was judged not ours to do. Do not "fix" it without the client's say-so. (There *is* a pre-existing orange in the design — `rgba(217,131,36,0.16)` in the `.table` background gradient — so it is not entirely foreign, but it does not match.)

---

## Section 7 — Recent work (2026-07-26 → 2026-07-27)

### 7a. Logo

`kudu-logo.png` was derived from the untouched original `.webp`. The original is **RGBA but has a baked-in white background** (0 transparent px, 37,828 opaque-white px), so dropping it straight into the cream `--paper` topbar would have shown a visible white box. Two transforms:

1. **Keyed white → alpha.** Not a binary cut: each pixel's alpha was derived from its distance from white and un-premultiplied toward `#FFAB15`, so the triangle's diagonals have no white fringe. Result: **0 opaque-white pixels remain.**
2. **Cropped to the content bbox** `(25,24) → (225,198)` → **200 × 174**, removing ~25px of baked padding so CSS owns all spacing.

`app/icon.png` (512×512) was produced from the same mark by padding to square on a transparent canvas — **aspect preserved, never stretched**. The previous favicon was the framework default (`/favicon.ico` returned 404).

**Verified:** natural ratio 200/174 = **1.1494**; rendered 32.17×28 = **1.1489** (topbar) and 64.36×56 = **1.1493** (landing) — no distortion. `scrollWidth === clientWidth` at both **1280px and 390px** — no overflow. Screenshots at both widths showed no white box on the cream paper or on the landing page's orange radial gradient. At ≤520px an existing media query hides `.topbar-sub`, so the mark does not crowd the `View menu` button.

**Revert:** `frontend/.logo-revert/page.tsx.bak`, `frontend/.logo-revert/globals.css.bak`.

### 7b. The tool-gap fix — the important one

**Symptom:** the agent went silent mid-conversation for several seconds at a time.

**Diagnosis, from journald.** Turns were classified by their metrics. Two baseline turns:

```
19:27:38   ttft 4.09s   451 text out /  65 audio out   push_cart same second
19:29:19   ttft -1.0    122 text out /   0 audio out   4× push_cart in 350ms
```

A turn with high `output_text_tokens` and **zero** `output_audio_tokens` is a tool call with no speech — function-call arguments are billed as text. The `4× push_cart` burst was the cart being pushed once per item, i.e. the model calling `order_dish` **four separate times**.

> **`ttft` here is time to first AUDIO, not first token.** Verified in the SDK: `_first_token_timestamp` is set by `_handle_response_audio_delta` (first audio chunk), or by `_handle_response_text_delta` *only if audio is already closed*. The audio-transcript handler does not set it, and no function-call-arguments handler sets it. So text — including tool arguments and hidden deliberation — accumulates *inside* the measured interval.

**Root cause: a prompt contradiction, not infrastructure.** The old rule 45 (*"Price first, then add… once the guest has heard its price and clearly agreed to* that *item"*) demanded quote→confirm→add per item; rule 22 demanded one call for all. A controlled repro on the old prompt (same code, prompt reverted, `LK_OPENAI_DEBUG=1`) produced **845 text tokens at ttft 7.37s**, with this as the *entire* visible output:

```
[0] message/output_audio  127 chars:
    "Just a quick check: the Kudu Spicy Chicken Sandwich is SAR 25, Cheese Fries
     are SAR 12, and a Pepsi is SAR 7. Adding those now."
[1] FUNCTION_CALL order_dish  args=139 chars
```

≈30 tokens of transcript + ≈45 tokens of arguments ≈ **75 visible tokens against 845 billed — ~770 tokens that appear nowhere in the `output` array.** Hidden deliberation, billed as output text, produced before the first audio byte. Note the visible text: the model quoting every price *and* adding without waiting — visibly straining to satisfy both rules at once.

**The fix (three parts):**

1. **`order_dish` signature changed** from `(dish_id: str, quantity: int)` to `(items: list[OrderLine])`, `OrderLine = {dish_id, quantity}`. Single-item calls are a one-element list. Batch validated before any mutation. The enum was **deliberately kept** at all 150 ids — dropping it would save 1,090 tokens but let the model emit a bad id, eat a `ToolError`, and retry, which is another round-trip of exactly the silence being removed.
2. **Rules 22 and 45 rewritten as one flow** — quote all, confirm once, add once.
3. **Rule 21 added** — filler required before *every* tool call, order tools included. The old prompt explicitly **exempted** them: *"(No filler is needed for the instant things you answer from memory — prices, what's on the menu, adding an item.)"* That exemption is what instructed the silence.

**Results — measured, not asserted:**

| | text out | ttft |
|---|---|---|
| v1 prompt, three-item order | **845** | **7.37s** |
| v2 prompt, same order | **80** | **0.68s** |

Across **five runs / 24 real turns** (one item, two items, three items, mid-order add ×2): **zero silent turns**, exactly **one `order_dish` call per guest request** with the right item count each time, **max ttft 1.34s**. The mid-order case confirms the semantics are right — it batches *within* a request and correctly does **not** batch *across* requests (two asks → two calls, totals 14 → 21 SAR).

Transcript evidence that the filler is genuinely spoken, aligned to the tool-call timestamp — **0.20s before** the call, with wording varying between runs (so it is generated, not recited):

```
20.00s  BEFORE -0.20   "Got it. One sec."
20.20s                 order_dish fires
23.00s  after  +2.80   "Nice. That's one Kudu spicy chicken sandwich, cheese fries, and a Pepsi."
28.00s  after  +7.80   "Your total is S.A.R. 44. Anything else?"
```

**What the fix did NOT do:** it does not remove the wait *before* the first word. A spoken preamble cannot precede its own first audio token. What it removed is the *silent* turn and the chained round-trips after it. `thinking_sound` (see §8) cannot reach that window either — `BackgroundAudioPlayer` fires on the agent-state change to `"thinking"`, which in the realtime path is attached to `first_tool_started_fut`, i.e. **after** generation completes. This was investigated and deliberately left alone as SDK-internal.

**Revert:** `backend/.toolgap-revert/agent.py.bak` and `menu_rag.py.bak` (pre-everything), `menu_rag.py.bak-v1` (multi-item change applied, price rewrite not yet).

> **Keep the `order_dish` invocation logger** (`agent.py:124–128`). It emits one line per *invocation*, not per item: `order_dish: 1 call, 3 item(s): 1xkudu_spicy_chicken_sandwich, 1xcheese_fries, 1xpepsi`. It was added deliberately so the logs answer "did the model batch or chain?" directly instead of by inference from `push_cart` bursts. It is the only direct evidence of call count — the SDK only emits a `function_tools_executed` event and logs nothing.

### 7c. systemd migration

Moved off tmux on 2026-07-27. Conventions, each of which exists for a specific failure:

- **node-direct `ExecStart`, never `npx`.** `npx next start` expands to `npm exec → sh → node`, so systemd would track the **npm wrapper as `MainPID`** and `Restart=always` would watch the wrapper rather than the server. Going straight to `/usr/bin/node …/next/dist/bin/next` keeps one process. (Also: systemd's minimal PATH would not find `npx` at all.)
- **`KillSignal=SIGINT`** on the agent. LiveKit treats **SIGTERM as "drain"** and waits up to `drain_timeout=1800s`, so a default stop would hang until `TimeoutStopSec` forced a SIGKILL. SIGINT takes the fast-shutdown path. `KillMode=control-group` still reaps all ~128 children.
- **`StartLimitIntervalSec=300` / `StartLimitBurst=5`** on the agent — more than 5 starts in 300s and systemd gives up rather than hammering LiveKit.
- **ngrok unit `After=`/`Wants=kudu-frontend.service`** so it doesn't dial a dead upstream on boot.
- **No secrets in unit files** — `systemctl cat` is world-readable. Next reads `.env.local` from `WorkingDirectory`; `agent.py` resolves `.env` from its own path.

---

## Section 8 — Built vs not built

| Feature | Status | Detail |
|---|---|---|
| Voice ordering | ✅ Built | Full speech-to-speech via `gpt-realtime-2`, voice `marin`. Model's own server-side VAD and turn detection — **no external STT/VAD/turn-detector is attached, deliberately** (`agent.py:265–268`: they "were desyncing the model's conversation state and causing it to cut off and speak gibberish"). |
| Menu RAG | ✅ Built | Chroma + `text-embedding-3-small` over `embedding_text`; top-k 5; 0.30 relevance floor; veg/price as hard metadata filters; background index warm-up. |
| Cart / receipt | ✅ Built | In-memory `OrderState`; live push to an on-screen receipt; coalesced RPC. |
| Multi-item batching | ✅ Built | 2026-07-27. One `order_dish` call per guest request; verified across 5 runs. |
| Item removal | ✅ Built | `remove_order_item` takes a list; hard error on unknown id. |
| Checkout | ✅ Built (mock) | Full overlay, method selection, placed state — see §6d. **Display-only.** |
| Payments | ❌ Not built (by design) | Nothing processes payment. `Demo only · no real payment is processed`. |
| Order cancellation (whole order) | ❌ Not built | Items can be removed individually; there is no "cancel the order" tool. Disconnect discards everything. |
| Pause / resume | ✅ Built | `set_paused` RPC; keeps session, memory and cart alive. |
| Background audio | ✅ Built | `bg_noise.mp3` (**22.05s, looped for the whole session**, volume 0.45) as ambience, plus `thinking_sound` = two built-in keyboard-typing clips (probabilities 0.7 + 0.4 = **1.1, so a clip always plays** — below 1.0 there would be a chance of silence). Fires on agent state → `"thinking"`. |
| Arabic support | ⚠️ Partial | Prompt says to answer fully in Arabic if the guest does, and Noto Kufi Arabic is loaded. But `TRANSCRIBE_LANG` defaults to **`en`**, and the STT prompt says *"Always transcribe in English using the Latin alphabet only"*, and `toEnglish()` **strips non-Latin glyphs from the guest's transcript**. So Arabic speech will be mis-transcribed by default. Set `TRANSCRIBE_LANG=ar` for an Arabic demo. **Untested by me.** |
| Cross-call memory | ❌ Not built | Everything is in-memory per session; lost on disconnect. No customer records, no order history, no persistence of any kind. |
| Order persistence / kitchen integration | ❌ Not built | "Sent to the kitchen" is a UI string. Nothing leaves the browser. |
| Allergen filtering | ❌ Not functional | Parameter and prompt section exist; **the data is empty**, so the filter is a no-op (§3, §5b). |
| Combo decomposition / modifiers | ❌ Not built | No component or option model in the data (§5b). |

---

## Section 9 — Open items and known bugs

### 9a. 🔴 Ambiguous confirmation produces silence — real, unfixed

Observed live on 2026-07-27. The agent asked *"Pepsi for 7 SAR. Add it?"*; the guest answered **"Yes, that is all."** — ambiguous between *"yes, add it"* and *"no, nothing more"*. The agent produced **no turn at all**: no `order_dish` call, no clarifying question, no acknowledgement. The item was never added and the guest was left with silence. Re-running with the unambiguous *"Yes, add the Pepsi"* worked first time, so the tooling is fine — this is a handling gap.

**Silence is the worst possible response to ambiguity.** There is currently no rule covering it: rule 42 covers *unintelligible audio*, not *intelligible but ambiguous* replies. **Needs a rule: when a confirmation could mean either yes-add or no-stop, ASK which.** Note this is exactly the class of thing that belongs in code-adjacent guardrails rather than the prompt (§3) — but at minimum it needs a prompt rule.

### 9b. Browser cart render after the schema change was never verified

`order_dish` changed shape on 2026-07-27 and the `push_cart` payload format was **not** changed — so the receipt *should* be unaffected. But this was never confirmed in a real browser. The test harness used for verification is a Python LiveKit client that **cannot register the `set_cart_content` RPC method** (only `page.tsx` does), so every push in testing failed with `RpcError: Method not supported at destination`. **Only a real browser session can confirm the receipt still renders.** This is the single highest-value 30-second check for the next person.

### 9c. `galadari-` room prefix and a wrong comment

`frontend/app/api/connection-details/route.ts:23`:

```ts
const room = `galadari-${Math.random().toString(36).slice(2, 10)}`;
```

Every Kudu room is named `galadari-…`, so **Kudu sessions are indistinguishable from Galadari sessions in the LiveKit dashboard** on a project shared by three agents. Cosmetic but actively misleading during triage.

Worse, the comments in the same file are **factually wrong**:

- `:3–4` — *"The agent uses automatic dispatch (no agent_name), so it joins whatever room the browser connects to."* **False.** `AGENT_NAME=kudu-agent` is set on both sides and explicit dispatch is used.
- `:20–22` — repeats the automatic-dispatch claim.
- `:29–31` — *"in production this is 'galadari-waiter'"*. **False.** It registers as `kudu-agent` (verified in journald).

A reader trusting these comments would conclude isolation doesn't apply here. It does — see §12.

### 9d. Other stale artefacts, dead code, and leftovers

- **All five READMEs are stale Galadari food-POC docs.** `README.md` → *"# Galadari Voice-Ordering POC"*, `backend/README.md` → *"# Backend — Galadari voice agent"*, `frontend/README.md` → *"# Frontend — Galadari ordering UI"*, `docs/README.md` → *"# Galadari — Voice Ordering Agent"*. `deploy/README.md` is a *"Devops skeleton"*. **Do not trust any of them** — this document supersedes them.
- **`backend/tools/build_menu.py`** docstring: *"Turn Kudu's live item export into Galadari's menu.csv schema… the Galadari agent reads a 17-column menu.csv."* Accurate about the schema's origin; the "Galadari agent" reference is stale.
- **`backend/_legacy/`** — `database.py`, `test_agent.py`. Not imported.
- **Backup files committed in-tree:** `backend/agent.py.bak-httpport`, `backend/.env.bak-agentname`, `backend/.env.bak-realtimemodel`. ⚠️ **The two `.env.bak-*` files are 432–439 bytes and almost certainly contain live secrets in plaintext** — I did not print their contents. **Recommend inspecting and deleting them, and treating the keys as exposed.**
- **`--font-bengali`** CSS variable holding Noto Kufi **Arabic** — deliberate, documented at `layout.tsx:19–22`, harmless but confusing.
- **`menu_rag.py:50` bare `load_dotenv()`** — cwd-dependent, unlike `agent.py`'s file-relative load (§2).
- **`on_session_end`** (`agent.py:248`) builds a session report and **throws it away** (`_ = json.dumps(...)`). Dead as written; presumably a debugging stub.
- **`RELEVANCE_THRESHOLD = 0.30`** is self-described as *"a starting value -- tune against real queries"*. No record of tuning.
- **No `TODO`/`FIXME`/`HACK` markers** anywhere in the Python or TypeScript.
- **Display rounding:** every price is formatted `:.0f`, so `2.5` shows as `3`. Totals are summed from true floats first, so the receipt can show component prices that don't visibly add up to the total.
- **An orphaned `next-server` still holds port 3020** — see §11.

### 9e. Git

**There is no git repository.** `git rev-parse --is-inside-work-tree` fails and there is no `.git/` at the project root or above it. A `.gitignore` exists at the root and in `frontend/`, but nothing is tracked. **There is no version history to consult** — this document and the `.bak` files in `.toolgap-revert/` and `.logo-revert/` are the only record of what changed.

---

## Section 10 — What's already gone wrong

Four incidents worth internalising before touching anything.

**1. An interrupted build reported as success — the site went down.**
A production build was run in a `/tmp` copy of the frontend with `node_modules` symlinked back to the real project. The report said *"compiled successfully, BUILD_ID changed"* — but the **live `.next` had no `BUILD_ID` at all** and its manifests were stub-sized. The build had landed somewhere other than where it was believed to have landed, and the site went down. **Lesson: verify a build landed where you think it did.** Check `cat .next/BUILD_ID` and manifest sizes *in the directory the server actually serves from*, not in the directory you ran the command in. A "compiled successfully" line proves compilation, not placement.

**2. Process lifecycle — `nohup &` is not detachment.**
`nohup` only blocks SIGHUP. The process still belongs to the invoking shell's session, so it **dies when VS Code (or the terminal) closes.** `setsid` genuinely detaches; **systemd is better than both** and is now what runs everything (§2, §7c). This cost an evening.

**3. ngrok slot contention.**
Free-tier ngrok accounts permit **one agent session at a time**. This box runs several tunnels across several accounts. **`ERR_NGROK_8012` means the tunnel is up but the upstream is dead** — the fix is to **restart the frontend, NOT ngrok.** Restarting ngrok on a slot-contended account can lose the slot entirely.

**4. Chasing the wrong cause.**
For the audio stutter (§7b), **CPU, network, and barge-in were all investigated first.** The actual cause was two prompt rules contradicting each other. **Look for contradictory instructions before looking at infrastructure.** The diagnostic that found it was per-turn token metrics from journald — specifically the ratio of `output_text_tokens` to `output_audio_tokens` — not any system-level tool.

**5. A green `systemctl status` does not mean it works.** Twice now. The agent unit's own comment says it: *"green status != working"*. Concretely, on 2026-07-27 the agent lost its LiveKit connection during an intermittent **DNS failure** (`Temporary failure in name resolution`), exhausted all 16 retries, and its connection task died — **inside a process that never exited**, so `Restart=always` never fired and `systemctl is-active` reported `active` throughout. The page loaded, the tunnel returned 200, and every call was silent. **Only `journalctl --user -u kudu-agent | grep "registered worker"` distinguishes a working worker from a dead one.** There is currently **no watchdog** for this (§13).

---

## Section 11 — Infrastructure (verified 2026-07-27)

Each claim checked live; corrections in **bold**.

| Claim | Verdict |
|---|---|
| Path `~/Voice_agents_2/kudu-drive-thru/` | ✅ Correct. `Voice_agents` (no `_2`) is Kapston. |
| Frontend `127.0.0.1:3021` | ✅ Bound by `next-server`. |
| Agent health `8082` (`KUDU_AGENT_HTTP_PORT`) | ✅ Bound, loopback only. |
| ngrok local API `4060` | ✅ Bound (`web_addr: localhost:4060` in the config). |
| ngrok `~/.config/ngrok/kudu.yml`, domain `mating-unpainted-thinly.ngrok-free.dev` | ✅ Correct; `addr: 3021`; reserved domain. |
| LiveKit `wss://that-corner-sq64jjhg.livekit.cloud` — **shared** | ✅ Correct. **Confirmed shared with Kapston** (verified in the sibling's `.env`). Bajaj is stated to share it too — **I could not verify Bajaj**, it is not on this box (§13). |
| `AGENT_NAME=kudu-agent` on both sides | ✅ **Verified byte-identical** in `backend/.env` and `frontend/.env.local`. Registration confirmed in journald: `agent_name: "kudu-agent"`, region **India West**. |
| Three systemd user units, enabled, `Linger=yes` | ✅ All three `active` + `enabled`; `Linger=yes`. |
| Agent prewarms 128 idle processes, ~13.7 GB, ~30s restart | ✅ **Confirmed.** `nproc` = 128; `MemoryCurrent` = **13.6 GB**; `TasksCurrent` = **583**. ⚠️ **Restart to *registered* is ~15s, not ~30s** — the worker registers first and the 128-process pool refills behind it. Budget 30s before expecting full capacity. |
| `OPENAI_API_KEY` shared with Bajaj, quota pooled | ⚠️ **Partly verified.** The key is present and **live** (`api.openai.com` returns 401 unauthenticated / the agent transacts fine). I **could not verify** which other projects use the same key — Bajaj is not on this box (§13). Treat pooling as true and assume exhaustion elsewhere can silence Kudu. |
| An orphaned process may still hold port 3020 | ✅ **Confirmed and still present.** PID **4077868**, `next-server (v14.2.35)`, started **Thu Jul 23 19:32:05 2026**, cwd = this frontend, serving a stale build. ⚠️ **It runs as uid 1005 — the same user — so `kill 4077868` works without sudo.** (It has been reported as needing sudo; that is not the case.) It is harmless because nothing points at 3020, but it is a stale listener. |

---

## Section 12 — The isolation constraint

**Three agents share one LiveKit project** (`that-corner-sq64jjhg`), isolated **only** by `AGENT_NAME`. Both guards **fail open**.

**Guard 1 — frontend dispatch** (`frontend/app/api/connection-details/route.ts:32–37`), quoted verbatim:

```ts
  const agentName = process.env.AGENT_NAME;
  if (agentName) {
    at.roomConfig = new RoomConfiguration({
      agents: [new RoomAgentDispatch({ agentName })],
    });
  }
```

If `AGENT_NAME` is missing or empty, the `if` is skipped, the room is created with **no dispatch configuration**, and any automatic-dispatch worker on the shared project can answer it.

**Guard 2 — backend registration** (`backend/agent.py:253`), quoted verbatim:

```python
@server.rtc_session(agent_name=os.getenv("AGENT_NAME", ""), on_session_end=on_session_end)
```

**The default is `""`.** In LiveKit, an empty `agent_name` means the worker registers for **automatic dispatch** — so a missing variable does not merely skip isolation, it makes the Kudu worker eligible to **pick up other projects' rooms**, including Kapston's. This is the exact failure the Bajaj sibling hit.

**Does Kudu have a startup guard? No.** There is **no** assertion, no non-zero exit, no warning on a missing or empty `AGENT_NAME` anywhere in `agent.py`, `menu_rag.py`, or the route. The only mitigation is documentary: the comment at `agent.py:37–41` warns that a cwd-relative `load_dotenv()` would silently produce this state and that *"The failure is silent: the page connects and nobody ever speaks."* That comment explains the danger but **enforces nothing**.

Bajaj now exits non-zero on a missing `AGENT_NAME`. **Kudu has no equivalent.** *(Reporting only — I was asked not to add one.)*

Load-bearing values that must never be renamed casually: `AGENT_NAME=kudu-agent` (both files), the systemd unit names, `~/.config/ngrok/kudu.yml` and its tunnel name `kudu`, `KUDU_AGENT_HTTP_PORT`, and — despite being ugly — the `galadari-` room prefix, which is a naming convention rather than a functional key but should be changed deliberately rather than incidentally (§9c).

---

## Section 13 — What I couldn't determine

- **Whether the browser receipt still renders after the `order_dish` schema change.** The push payload format did not change, so it *should*, but the Python test harness cannot register `set_cart_content` and no real browser session was run against the new build. See §9b. **This is the top open verification.**
- **Which projects actually share the `OPENAI_API_KEY`, and whether Bajaj shares the LiveKit project.** Bajaj is not on this machine — the user states it lives on a Mac at `~/Desktop/That Corner/New two POCs/bajaj-health-voice/`. I verified Kapston shares the LiveKit URL; Bajaj I took on report only.
- **The contents of `backend/.env.bak-agentname` and `.env.bak-realtimemodel`.** I deliberately did not print them. Their size (432–439 B) matches the live `.env`, so they very likely contain full secrets — but I did not confirm, and cannot say whether those keys were ever rotated.
- **How many menu rows are non-`regular` in `popularity_category`.** I sampled three rows (all `regular`) and did not count the full column, so I cannot say how much signal rules 25/48 ("lean on best-sellers") actually have.
- **Whether `total_calorie` / `total_protein` are empty across all 150 rows or only the sampled ones.** The three rows I inspected were empty; I did not audit the column.
- **Whether the Arabic path works.** The prompt supports it and the font is loaded, but `TRANSCRIBE_LANG=en`, the STT prompt forces Latin script, and `toEnglish()` strips non-Latin glyphs from the guest transcript. I did not run an Arabic session. Expect it to be broken by default.
- **Whether `RELEVANCE_THRESHOLD = 0.30` was ever tuned.** The comment says to tune it; no git history exists to check.
- **Real end-to-end audio quality as a human hears it.** All verification used synthetic TTS through a Python LiveKit client. Timings measured that way include server-side VAD behaviour that may differ from a real microphone — a guest-perceived gap of 6.33s was measured once and is **not** a reliable figure for a real mic.
- **Whether the three remaining prompt contradictions (§4) actually cost latency.** They are the same *shape* as the one that did, but I did not measure them. Measure before and after any fix; do not assume.
- **Why the agent produced no turn at all for the ambiguous confirmation** (§9a) rather than any response. The metrics show no fifth turn was generated. Whether the model declined to respond or the turn was never triggered is not determinable from the logs I have.

---

*File: `~/Voice_agents_2/kudu-drive-thru/docs/KUDU_HANDOFF.md`*
