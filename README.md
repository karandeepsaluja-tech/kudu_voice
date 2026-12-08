# Galadari Voice-Ordering POC

A voice-driven drive-thru ordering demo: a **LiveKit voice agent** (Python) that takes
spoken orders over a realtime audio session, backed by a **RAG menu index**, plus a
**Next.js playground UI** to talk to it from the browser.

## Layout

| Path | What it is |
|------|------------|
| `backend/`  | Python LiveKit agent + menu RAG. Ships via its own `Dockerfile`. |
| `frontend/` | Next.js browser UI (Vercel-deployable). Talks to the agent over LiveKit. |
| `deploy/`   | Devops skeleton — systemd units, ngrok, Vercel notes (see `deploy/README.md`). |
| `docs/`     | Project docs (the original README lives here). |
| `chroma-storage/` | Leftover RAG vector store from a previous run, orphaned at the root. The backend regenerates its own `backend/chroma-storage/` on first run — this one is safe to delete. |

> `.venv/` now lives under `backend/`. `.git/`, `__pycache__/`, and `.claude/` stay at the root.

## Run it

**Backend** (run from `backend/`):
```bash
cd backend
python -m venv .venv && source .venv/bin/activate   # recreate the env in place
pip install -r requirements.txt
python agent.py start                                # needs .env (LiveKit + OpenAI creds)
```

**Frontend** (run from `frontend/`):
```bash
cd frontend
npm install
npm run dev                                          # needs .env.local (see .env.local.example)
```

## Deploy
- **Backend:** the Docker build context is `backend/` → `docker build -t galadari-agent backend/`
- **Frontend:** deploy `frontend/` to Vercel (set the project **Root Directory** to `frontend`).

See `backend/README.md`, `frontend/README.md`, and `deploy/README.md` for specifics.
