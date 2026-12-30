# EDMO 360 - Campaign Planner

Production-style monorepo foundation for an SDE internship campaign planning application.

## Applications

- `frontend/`: Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, and Lucide React.
- `backend/`: Express.js REST API, strict TypeScript, Mongoose, Zod validation, and centralized errors.

## Prerequisites

- Node.js 20 or later
- npm
- MongoDB (optional for the initial health check; required for database-backed features)

## Setup

```powershell
npm install
npm install --prefix frontend
npm install --prefix backend

Copy-Item frontend/.env.example frontend/.env.local
Copy-Item backend/.env.example backend/.env
```

Update the environment files with values for your local machine.

## Run

Run both applications:

```powershell
npm run dev
```

Run individually:

```powershell
npm run dev --prefix backend
npm run dev --prefix frontend
```

- Frontend: http://localhost:3000
- Backend health: http://localhost:5000/api/health

## Quality commands

```powershell
npm run typecheck
npm run lint
npm test
npm run build
```

## Architecture

The frontend separates pages/UI (`app`, `components`) from API transport (`services`, `lib`, `types`) and stateful API hooks (`hooks`). The backend is intentionally kept in a single [backend/src/index.server.ts](/C:/Users/rajpu/Desktop/360-Campaign-Planer/backend/src/index.server.ts) entry file for this initial phase, including Express configuration, routes, MongoDB connection, and centralized error handling.

Gemini integration is intentionally deferred. Database-backed features can be added through Mongoose models and services without changing the initial application boundary.

## Manual configuration

1. Set `NEXT_PUBLIC_API_BASE_URL` to the deployed frontend API origin.
2. Set `CORS_ORIGINS` to a comma-separated list of allowed frontend origins.
3. Set `MONGO_URI` to your MongoDB connection string.
4. Add provider secrets only to local environment files or deployment secret stores; never commit secrets.
