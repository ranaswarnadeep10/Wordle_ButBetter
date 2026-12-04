# Deployment Guide

## 1. PostgreSQL Database (Supabase / Neon / Railway)
1. Provision a managed PostgreSQL 15+ instance.
2. Copy the connection URI (`postgresql://user:pass@host:5432/dbname`).
3. Run `backend/migrations/001_initial_schema.sql` against the database (or allow FastAPI startup to create tables and seed the dictionary automatically).

## 2. Backend Deployment (Render / Railway)
1. Create a new Web Service pointing to the `backend/` directory.
2. **Build Command**: `pip install -r requirements.txt`
3. **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
4. **Environment Variables**:
   - `DATABASE_URL`: Your PostgreSQL connection string
   - `SECRET_KEY`: High-entropy 64-character random hex string
   - `RESET_TIMEZONE`: `Asia/Kolkata`
   - `CORS_ORIGINS`: `https://your-vercel-domain.vercel.app`

## 3. Frontend Deployment (Vercel)
1. Import the repository into Vercel and set the Root Directory to `frontend`.
2. **Framework Preset**: Vite
3. **Build Command**: `npm run build`
4. **Output Directory**: `dist`
5. **Environment Variables**:
   - `VITE_API_URL`: `https://your-backend-service.onrender.com/api`
6. Deploy and verify PWA manifest, daily countdown, and API connectivity.
