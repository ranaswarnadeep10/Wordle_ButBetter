# WORDLE – Unlimited & Daily Word Guessing Platform

A complete, production-ready Wordle web application built with **React + Vite + Tailwind CSS**, **Python FastAPI**, and **PostgreSQL**.

## Features
- **Two Separate Game Modes**:
  - **Unlimited Mode**: Consecutive 5-letter word rounds with zero waiting time, separate statistics, and streak tracking.
  - **Daily Challenge**: One official shared word per calendar day (resets at midnight **IST / Asia/Kolkata**), live countdown timer, non-spoiler emoji grid sharing, and separate daily streaks.
- **Accurate Two-Pass Evaluation Engine**: Handles duplicate letters accurately on the backend without ever exposing the target word prior to round completion.
- **Interactive 5x6 Grid & QWERTY Keyboard**: Supports both physical keyboard typing and on-screen virtual keys, persistent key color states (Green > Yellow > Gray), tile flip animations, and refresh persistence.
- **Guest & Registered Accounts**: Play immediately as a guest (tracked via persistent anonymous ID + local state) or register/login via JWT to synchronize statistics, streaks, and gameplay history across devices.
- **Statistics, History & Leaderboard**: Personal bests, guess distribution bar charts (1–6), recent game history, and daily challenge leaderboard.
- **Theme, Sound, Difficulty & PWA**: Light/Dark mode toggle, Web Audio API feedback sounds, Normal/Hard difficulty modes, and Progressive Web App (PWA) manifest + service worker support.

---

## Project Structure
```text
wordle-fullstack-app/
├── backend/                  # FastAPI + SQLAlchemy + PostgreSQL backend
│   ├── app/
│   │   ├── core/             # Config, security (JWT/bcrypt), timezone helpers
│   │   ├── db/               # Database session, SQLAlchemy models, seed words
│   │   ├── engine/           # Two-pass Wordle evaluator & dictionary validator
│   │   ├── routers/          # Auth, Game, Daily, Statistics, History, Leaderboard
│   │   ├── schemas/          # Pydantic request/response schemas
│   │   └── main.py           # FastAPI application entrypoint
│   ├── migrations/           # Raw SQL schema & initial migration
│   ├── tests/                # Pytest functional & game-engine test suite
│   ├── requirements.txt
│   └── .env.example
├── frontend/                 # React + Vite + Tailwind CSS frontend
│   ├── public/               # PWA manifest, service worker, icons
│   ├── src/
│   │   ├── api/              # Axios client with auth & guest-id headers
│   │   ├── components/       # Grid, Keyboard, Modals (Stats, Help, Settings, Auth, Leaderboard)
│   │   ├── context/          # Auth & Theme contexts
│   │   ├── utils/            # Sound synthesizer, share formatter, countdown helper
│   │   ├── App.jsx           # Main game controller
│   │   └── main.jsx
│   ├── package.json
│   └── .env.example
├── docs/
│   ├── API_DOCUMENTATION.md
│   └── DEPLOYMENT.md
└── docker-compose.yml        # One-command local PostgreSQL + Backend + Frontend setup
```

---

## Local Setup Instructions

### Prerequisites
- Python 3.11+
- Node.js 18+
- PostgreSQL 15+ (or Docker)

### Option A: Quick Start with Docker Compose
```bash
docker-compose up --build
```
- Frontend: `http://localhost:5173`
- Backend API & Swagger Docs: `http://localhost:8000/docs`

### Option B: Manual Local Setup

#### 1. Database Setup
Create a PostgreSQL database named `wordle_db` and apply the schema (or let SQLAlchemy auto-initialize on startup):
```bash
psql -U postgres -c "CREATE DATABASE wordle_db;"
psql -U postgres -d wordle_db -f backend/migrations/001_initial_schema.sql
```

#### 2. Backend Setup
```bash
cd backend
cp .env.example .env
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

#### 3. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

#### 4. Run Automated Backend Tests
```bash
cd backend
pytest -v
```
