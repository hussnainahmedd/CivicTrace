# CivicTrace — Setup (Planned)

> This setup does **not work yet** — no code exists. These are the planned steps for when development starts. Do not run them now.

## You will need

- Node.js (LTS) and npm
- Python 3.11+ (for AI training and inference)
- PostgreSQL with PostGIS (or the chosen hosted database — provider not decided yet)
- Git and a GitHub account with access to this private repository

## Planned steps

1. Clone the repository:
   `git clone https://github.com/hussnainahmedd/CivicTrace.git`
2. Backend:
   - `cd backend`, install dependencies, copy `.env.example` to `.env` and fill in the database URL and secrets (never commit `.env`).
   - Run migrations, then start the API.
3. Frontend:
   - `cd frontend`, install dependencies, set the API URL in `.env`, then start the app.
4. AI service:
   - `cd ai`, set up a Python virtual environment, install requirements, and point the backend at the AI service URL.
   - Datasets are downloaded separately (see `ai/datasets/`) and are never committed.
5. Open the app, register a citizen account, and report your first complaint.

## Demo data

- Seed data for local testing lives in `backend/src/database/seeds/` and is clearly marked as simulated.
- Demo data must never be presented as genuine government records.
