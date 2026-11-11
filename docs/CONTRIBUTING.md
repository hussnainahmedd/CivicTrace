# Contributing to CivicTrace

CivicTrace is an individual semester project by Hussnain Ahmad (BSCS, Air University, Islamabad). This guide keeps the work clean and easy to follow.

## Commits

- One commit per clear step. Never bundle unrelated changes.
- Write commit messages in easy, simple sentences so anyone can know what was done — for example: "Add frontend and backend folder structure".
- Never commit secrets, API keys, passwords, or `.env` files.
- Never commit datasets or trained model files.

## Branches

- `main` is the stable branch. Development happens on short feature branches (for example `feature/complaint-reporting`) and is merged when the feature works.
- No direct pushes of half-finished work to `main`.

## Code rules (when development starts)

- Frontend: React + TypeScript. One feature, one folder (`src/features/<name>/`).
- Backend: NestJS. One business area, one module (`src/modules/<name>/`).
- Every endpoint validates input and checks the caller's role.
- Every new feature gets a test before it is called done.
- No fake data in code: demo data lives in `backend/src/database/seeds/` and is clearly labelled.

## Documents

- Product changes update `docs/PRD.md`. Security changes update `docs/SECURITY.md`. New choices go in `docs/DECISIONS.md`.
- Keep the README honest: no progress, numbers, or screenshots that do not exist yet.
