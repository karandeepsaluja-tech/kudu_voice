# Frontend — Galadari ordering UI

A Next.js 14 playground that connects to the LiveKit voice agent and shows the live order/cart.

## Files
- `app/page.tsx` — main UI (mic, transcript, cart). Imports the static menu from `./menu`.
- `app/menu.ts` — **static** menu module (auto-generated from `backend/data/menu.csv`; the UI does not read the CSV at runtime).
- `app/api/connection-details/route.ts` — mints a LiveKit access token from `LIVEKIT_*` env vars.
- `app/layout.tsx`, `app/globals.css` — app shell + styles.

## Run
```bash
cd frontend
npm install
npm run dev            # http://localhost:3000
```
Requires `.env.local` with `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, and
`AGENT_NAME` — see `.env.local.example`. `.env.local` holds real secrets and is git-ignored.

## Deploy (Vercel)
Deploy this `frontend/` folder — set the Vercel project's **Root Directory** to `frontend`.
The app is self-contained: every import is either an npm package or relative (`./menu`), and it
reaches the backend only over LiveKit using the env vars above — there is no filesystem coupling
to `backend/`.
