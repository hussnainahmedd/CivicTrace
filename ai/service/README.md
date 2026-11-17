# CivicTrace AI service

A small Python service (FastAPI + onnxruntime) that runs the two
trained YOLO11n models — road damage (RDD2022) and litter (TACO) —
on a complaint photo and answers with what each model detected.
It is a **pure detector**: it never touches the database and never
decides a category. The NestJS backend calls it, turns the
detections into a suggested category / department, stores the
result on the complaint and advances it to `ai_analysed`.

## Files

- `main.py` — the FastAPI app: `GET /health`, `POST /analyze`.
- `detect.py` — ONNX loading, letterbox preprocessing, NMS, labels.
- `requirements.txt` — runtime deps only (no torch at runtime).
- The models live in `../models/{road-damage,litter}/best.onnx`
  (exported 2026-11-16, ~10.7 MB each, committed in this repo so
  the service needs no download step at deploy time).

## Run locally

```bash
cd ai/service
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000
```

Then, from another terminal:

```bash
curl http://localhost:8000/health
curl -X POST http://localhost:8000/analyze \
  -F "image=@/path/to/a/photo.jpg"
```

A photo with no road damage and no litter answers honestly with
empty detection lists — the service never guesses a category.

## Deploy on Render (owner's clicks — second service, next to the NestJS backend)

1. Render Dashboard → **New + → Web Service** → pick the
   `hussnainahmedd/CivicTrace` repo.
2. **Root Directory:** `ai/service` · **Runtime:** Python 3 ·
   **Region:** same as the backend.
3. **Build Command:** `pip install -r requirements.txt`
4. **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
5. Leave the plan on **Free** (512 MB RAM is enough: onnxruntime
   only, no torch; both models load in ~100 MB).
6. **Environment variables** on this service:
   - `AI_SERVICE_TOKEN` — any long random string (optional but
     recommended; the NestJS backend must carry the same value).
7. **Environment variables** on the existing NestJS backend service:
   - `AI_SERVICE_URL` — this service's Render URL, e.g.
     `https://civictrace-ai.onrender.com` (no trailing slash).
   - `AI_SERVICE_TOKEN` — the same value as in step 6.
8. Deploy, then open `<ai-service-url>/health` — it must answer
   `{"status":"ok","models":{"road_damage":true,"litter":true}}`.

Free-tier note (same as the backend): the service sleeps after
~15 idle minutes, so the first analysis after a quiet spell takes
~30–50 s to wake. The tracking page says so while it waits.

## Security note

With no `AI_SERVICE_TOKEN` set, anyone who knows the service URL
can POST it photos for inference — it holds no data and answers
only with detections, but set the token in production.
