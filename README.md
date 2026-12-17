# ContentForge

ContentForge is a content regeneration platform that turns one source into polished, audience-ready deliverables.

## What it does

- Accepts text, URLs, documents, images, and video as source material.
- Generates LinkedIn posts, advisories, executive summaries, presentations, and infographic content.
- Supports Gemini with configurable Mistral or Groq fallbacks.
- Saves each user's transformations and generated content in SQLite or PostgreSQL.
- Provides email/password authentication and Google sign-in.
- Connects publishing accounts for LinkedIn and Gmail.

## Stack

- Frontend: Next.js, React, TypeScript, and Tailwind CSS
- Backend: FastAPI, SQLAlchemy, and Python
- Storage: SQLite by default; PostgreSQL supported through `DATABASE_URL`
- AI: Google Gemini with optional Mistral and Groq fallbacks

## Quick start

### 1. Configure the backend

```bash
cd backend
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
cp ../.env.example .env
```

Add at least a `GEMINI_API_KEY` and a strong `SECRET_KEY` to `backend/.env`.

### 2. Install the frontend

```bash
cd frontend
npm install
```

### 3. Start the application

From the project root:

```bash
./start.sh
```

The dashboard runs at [http://localhost:3000](http://localhost:3000) and the API at [http://localhost:8000](http://localhost:8000).

To use different ports:

```bash
BACKEND_PORT=8100 FRONTEND_PORT=3100 ./start.sh
```

## Configuration

Copy `.env.example` to `backend/.env`. The most important settings are:

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Primary AI provider |
| `GROQ_API_KEY`, `MISTRAL_API_KEY` | Optional fallback providers |
| `FALLBACK_ORDER` | Fallback order, for example `groq,mistral` |
| `DATABASE_URL` | SQLite or PostgreSQL connection string |
| `SECRET_KEY` | Signs user sessions and OAuth state |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google sign-in and Gmail integration |
| `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET` | LinkedIn publishing integration |
| `FRONTEND_URL` | Frontend origin used by OAuth redirects |

The default database is `sqlite:///./content-forger.db`. For PostgreSQL, set a connection string such as:

```text
DATABASE_URL=postgresql://user:password@localhost:5432/contentforge
```

The backend creates required tables on startup. Local database files are ignored by Git.

## Project layout

```text
frontend/   Next.js dashboard and authentication screens
backend/    FastAPI API, auth, generation, persistence, and integrations
docs/       Architecture and product documentation
start.sh    Local development launcher
```

## Development commands

```bash
# Frontend production build
cd frontend && npm run build

# Backend tests
cd backend && .venv/bin/python -m unittest discover -s tests -v
```

## Security notes

- Never commit `backend/.env`, API keys, OAuth secrets, or database files.
- Use unique production values for `SECRET_KEY` and `TOKEN_ENCRYPTION_KEY`.
- Configure Google and LinkedIn redirect URIs for deployed frontend/backend URLs.
