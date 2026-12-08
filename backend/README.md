# Backend — Galadari voice agent

A Python **LiveKit Agents** worker: a speech-to-speech drive-thru waiter built on the OpenAI
Realtime model, with a Chroma-backed RAG index over the menu.

## Files
| File | Role |
|------|------|
| `agent.py` | Entry point — `python agent.py start`. Wires the LiveKit session, tools, and background audio. |
| `menu_rag.py` | Builds/queries the Chroma index from `data/menu.csv` (`SYSTEM_PROMPT`, `query_menu`, …). |
| `order.py` | Order/cart state model. |
| `data/menu.csv` | Menu source of truth (parsed for the catalog + embedded for RAG). |
| `bg_noise.mp3` | Ambient audio played during a session. |
| `requirements.txt` | Python dependencies. |
| `Dockerfile`, `.dockerignore` | Container build (context = this folder). |
| `.env` | LiveKit + OpenAI credentials. Git- and docker-ignored; not baked into the image. |
| `_legacy/` | Dead code from an earlier version — kept for reference, not imported by anything. |

## Why everything is a sibling here
- `menu_rag.py` resolves `data/menu.csv` and `chroma-storage/` **relative to itself** (`Path(__file__).parent`).
- `agent.py` loads `bg_noise.mp3` from its **own** directory and imports `menu_rag` / `order` as siblings.

So these files must all live in this one folder — which they now do.

## Run
```bash
cd backend                       # run FROM here: load_dotenv() + all paths are relative
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python agent.py start
```
On first run the RAG index is built at `backend/chroma-storage/` from `data/menu.csv`
(embeddings via OpenAI). Any `chroma-storage/` at the repo root is a leftover from a previous
run and can be deleted.

## Docker
```bash
docker build -t galadari-agent .     # build context = backend/
```
`.env` is docker-ignored — inject credentials at runtime, not into the image.

> Note: `_legacy/` is **not** excluded by `.dockerignore`, so `COPY . .` copies it into the
> image (~38 KB, harmless). Add `_legacy/` to `.dockerignore` if you want it left out.
