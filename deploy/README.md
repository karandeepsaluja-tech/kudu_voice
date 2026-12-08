# deploy/ — Devops skeleton

Placeholder for deployment / ops assets. Nothing here is wired up yet — this is where the
following land as the POC moves to a host/VM:

- `systemd/` — unit file(s) to run the backend agent as a service (`python agent.py start`).
- **ngrok** — tunnel config for exposing local dev to LiveKit / webhooks.
- **Vercel** — notes for the frontend deploy (project Root Directory = `frontend`).

## Deploy reminders
- **Backend:** Docker build context is `backend/` → `docker build -t galadari-agent backend/`.
  `.env` is docker-ignored and injected at runtime, not baked into the image.
- **Frontend:** deploy `frontend/` to Vercel (Root Directory = `frontend`).
- Run the agent **from `backend/`** so `load_dotenv()` and the relative `data/` / `bg_noise.mp3`
  / `chroma-storage/` paths resolve correctly.
