"""CivicTrace AI service — FastAPI + onnxruntime (Day 2, 2026-11-17).

A small Python service that sits beside the NestJS backend on Render
and answers one question: what do the two trained YOLO11n models see
in this photo? It is a pure detector — it never touches the database
and never decides a category. The NestJS backend calls it with the
photo bytes, turns the detections into a suggested category /
department, stores the result and advances the complaint to
`ai_analysed`.

Endpoints:
  GET  /health    — is the service up, and are both models loaded?
  GET  /          — service info
  POST /analyze  — multipart `image` -> detections from both models

Auth: if AI_SERVICE_TOKEN is set, POST /analyze requires the same
value in the `X-AI-Service-Token` header (the NestJS backend sends
it). With no token set the service answers anyone — fine for local
dev, never for production.
"""

from __future__ import annotations

import io
import os
from contextlib import asynccontextmanager

import onnxruntime as ort
from detect import Detector, ModelResult, load_detectors
from fastapi import FastAPI, File, Header, HTTPException, UploadFile
from fastapi.responses import JSONResponse
from PIL import Image, UnidentifiedImageError

MAX_IMAGE_BYTES = 10 * 1024 * 1024

detectors: dict[str, Detector] = {}
load_error: str | None = None


@asynccontextmanager
async def lifespan(_app: FastAPI):
    global load_error
    try:
        detectors.update(load_detectors())
    except Exception as exc:  # noqa: BLE001 — boot must report, not crash
        load_error = str(exc)
    yield


app = FastAPI(title="CivicTrace AI service", lifespan=lifespan)


def _require_token(token: str | None) -> None:
    expected = os.environ.get("AI_SERVICE_TOKEN")
    if expected and token != expected:
        raise HTTPException(status_code=401, detail="Invalid AI service token.")


def _detection_dict(result: ModelResult) -> dict:
    return {
        "model": result.model,
        "count": result.count,
        "top_confidence": result.top_confidence,
        "detections": [
            {
                "label": d.label,
                "display": d.display,
                "confidence": d.confidence,
                "bbox": d.bbox,
            }
            for d in result.detections
        ],
    }


@app.get("/")
async def index() -> dict:
    return {
        "service": "civictrace-ai",
        "models": ["road_damage (YOLO11n, RDD2022)", "litter (YOLO11n, TACO)"],
        "endpoints": ["GET /health", "POST /analyze"],
    }


@app.get("/health")
async def health() -> dict:
    return {
        "status": "ok" if not load_error and len(detectors) == 2 else "degraded",
        "models": {
            "road_damage": "road_damage" in detectors,
            "litter": "litter" in detectors,
        },
        "load_error": load_error,
        "onnxruntime": ort.__version__,
    }


@app.post("/analyze")
async def analyze(
    image: UploadFile = File(...),
    x_ai_service_token: str | None = Header(default=None),
) -> JSONResponse:
    _require_token(x_ai_service_token)
    if load_error or len(detectors) != 2:
        raise HTTPException(
            status_code=503,
            detail=f"AI models did not load: {load_error or 'unknown error'}",
        )

    raw = await image.read()
    if len(raw) > MAX_IMAGE_BYTES:
        raise HTTPException(
            status_code=413, detail="Photo is over 10 MB — send a smaller one."
        )
    try:
        photo = Image.open(io.BytesIO(raw)).convert("RGB")
    except (UnidentifiedImageError, OSError):
        raise HTTPException(
            status_code=400, detail="That file is not a readable image."
        )

    road = detectors["road_damage"].run(photo)
    litter = detectors["litter"].run(photo)
    return JSONResponse(
        {
            "image": {"width": photo.size[0], "height": photo.size[1]},
            "road_damage": _detection_dict(road),
            "litter": _detection_dict(litter),
        }
    )
