# ai-analysis

The AI suggestion card's backend (built 2026-11-17, Day 2 of the
daily builds).

- `POST /api/ai/analyze/:id` — runs the two YOLO11n models on the
  complaint's photo via the Python AI service (`ai/service/`), stores
  the detections + suggestion on the complaint (`ai_analysis`, see
  migration 005) and advances the status Submitted → AI Analysed.
  Idempotent: a stored analysis is returned, never re-run.
- `GET /api/ai/status` — whether the AI service is configured and
  reachable, so the card can say so honestly instead of spinning.

The service never talks to the AI models directly and never decides
a category itself — the suggestion logic lives in
`ai-analysis.service.ts`, and the AI service stays a pure detector.
