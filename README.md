# AI-Powered Smart Employee Onboarding and Management System (Employee Onboarding Assistant)

Final-year full-stack project built with **React + Vite**, **Node.js + Express**, **MongoDB Atlas**, **Redis**, **JWT + bcryptjs**, **Jest + Supertest**, **GitHub Actions**, **Render**, and **Vercel**.

## Recommended Free / Developer AI & Vector Setup
- **LLM & Embeddings:** **Google Gemini API** (`gemini-2.5-flash` for RAG Q&A, quiz generation, and learning recommendations; `text-embedding-004` for generating vector embeddings from company handbook chunks). Includes an automatic local fallback / deterministic mode if `GEMINI_API_KEY` is not yet configured so your app and tests still work out of the box.
- **Vector Search:** **MongoDB Atlas Vector Search** (stored directly inside the `HandbookChunk` collection alongside `sourceTitle`, `section`, `pageOrChunk`, and `embedding` vectors, with cosine-similarity fallback in Node.js for local/test environments without an Atlas Vector Search index).

## Project Structure
```text
ai-onboarding-system/
├── backend/
│   ├── src/
│   │   ├── config/         # DB, Redis, Gemini & Swagger/env helpers
│   │   ├── controllers/    # Auth, Employee, Task, AI (RAG/Quiz/Learn), Analytics
│   │   ├── middleware/     # JWT auth, role guard, error handler, cache middleware
│   │   ├── models/         # User, OnboardingTask, HandbookChunk, QuizAttempt
│   │   ├── routes/         # Express routers
│   │   ├── services/       # Role/dept task templates, RAG engine, quiz & learning AI, delay alerts
│   │   ├── utils/          # Seed script & helpers
│   │   ├── app.js          # Express app setup
│   │   └── server.js       # Server & Redis/Mongo startup
│   ├── tests/              # Jest + Supertest integration tests
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/            # Axios client with JWT interceptor
│   │   ├── components/     # Navbar, ProtectedRoute, Toast, StatsCard, ProgressBar
│   │   ├── context/        # AuthContext (HR/Admin & Employee sessions)
│   │   ├── pages/          # Login, Register, HRDashboard, EmployeeDashboard, HandbookAssistant, QuizPage, LearningHub
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
├── .github/workflows/ci-cd.yml
├── render.yaml
└── vercel.json
```

## Quick Start (Local Development)

### 1. Backend Setup
```bash
cd backend
cp .env.example .env
# Edit .env with your MongoDB Atlas URI, Redis URL (or leave empty to use in-memory fallback), JWT_SECRET, and GEMINI_API_KEY
npm install
npm run seed
npm run dev
```

### 2. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

### Demo Credentials (created by `npm run seed`)
- **HR / Admin:** `hr@company.com` / `HrPass@123`
- **Employee (Engineering):** `alex.dev@company.com` / `EmpPass@123`
- **Employee (HR):** `priya.hr@company.com` / `EmpPass@123`

## Deployment
- **Backend (Render):** Connect your GitHub repository, set root directory to `backend`, build command `npm install`, start command `npm start`, and add environment variables (`MONGODB_URI`, `REDIS_URL`, `JWT_SECRET`, `GEMINI_API_KEY`, `CLIENT_URL`).
- **Frontend (Vercel):** Connect your GitHub repository, set root directory to `frontend`, framework preset Vite, and add `VITE_API_URL` pointing to your Render backend URL + `/api`.
