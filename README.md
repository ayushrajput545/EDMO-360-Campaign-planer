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

## Authentication API

The authentication API uses short-lived JWTs stored in HTTP-only cookies. A bearer token is also accepted for API clients.

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a user |
| `POST` | `/api/auth/login` | Public | Create a session |
| `POST` | `/api/auth/logout` | Public | Clear the session cookie |
| `GET` | `/api/auth/me` | Authenticated | Return the current user |
| `POST` | `/api/campaigns` | `MARKETING` | Create a campaign |
| `GET` | `/api/campaigns` | `MARKETING` | List campaigns |

Registration and login JSON:

```json
{
  "name": "Demo User",
  "email": "demo@example.edu",
  "password": "AtLeast8Characters",
  "role": "MARKETING"
}
```

Login requires only `email` and `password`.

Unauthenticated protected requests return `401`. Authenticated users without the required role return `403`.

## Development demo users

Run:

```powershell
npm run seed:dev --prefix backend
```

Development-only credentials:

- Marketing: `marketing@connected.example.edu` / `MarketingDemo!2026`
- Admissions: `admissions@connected.example.edu` / `AdmissionsDemo!2026`

The seed is blocked when `NODE_ENV=production`. It does not overwrite existing users.

## Campaign recommendations

Rule-based channel recommendations are generated server-side from saved campaign briefs. Channel names, audiences, objectives, reasons, default budget percentages, and CPR values are configured in `backend/src/config/recommendation-channels.ts`.

Estimated registrations use integer rounding:

```text
estimated registrations = round(channel budget / cost per registration)
```

Endpoints:

- `GET /api/campaigns/:id/recommendations` generates or retrieves recommendations.
- `POST /api/campaigns/:id/recommendations` persists selected channels and editable budgets.
- `POST /api/campaigns/:id/approve` validates and approves the campaign plan.

Approval requires at least one selected channel and a selected budget no greater than the campaign's paid budget. Budget and registration calculations are recalculated and enforced by the backend.

## Content generation

Set `TEXT_GENERATION_PROVIDER=template` for offline template generation or `TEXT_GENERATION_PROVIDER=gemini` to use the official Google Gemini SDK. The template provider is mandatory and is used automatically when Gemini is unavailable or fails.

Gemini settings:

```env
TEXT_GENERATION_PROVIDER=template
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.0-flash
```

Never expose `GEMINI_API_KEY` to the frontend. All Gemini requests are made from the Express backend.

Asset APIs:

- `POST /api/campaigns/:id/assets/generate`
- `GET /api/campaigns/:id/assets`
- `POST /api/campaigns/:id/assets/:assetId/regenerate`

Assets can only be generated for approved campaigns. Gemini responses are required to be structured JSON and are validated before persistence.

## Campaign asset validation

Backend approval validates the latest saved asset before changing its status to `APPROVED`.

The centralized validation engine enforces:

- Google Search Ads headlines: maximum 30 characters
- Google Search Ads descriptions: maximum 90 characters
- Rule-based detection of guaranteed admission, employment, salary, career, and educational outcomes
- Registration forms must contain explicitly identifiable email consent represented as a checkbox with clear consent wording

Validation errors contain the asset ID, field name, error type, message, and character counts where applicable. Frontend counts are informational; approval remains blocked independently by backend validation.

Run validation tests:

```powershell
npm test --prefix backend
```

## Campaign launch and audit logging

Approved campaigns with every required asset approved can be simulated through:

```text
POST /api/campaigns/:id/launch
```

Launch is idempotent and records a launch timestamp, launched channel details, and a launch summary. The confirmation UI displays campaign name, selected channels, allocated budget, estimated registrations, and approved asset count before explicit confirmation.

Server-generated audit logs cover plan approval, asset approval/edit/regeneration, and campaign launch. Activity logs are available through:

```text
GET /api/campaigns/activity
```

The Activity Logs page supports action and campaign filtering.

## Campaign AI chat

Marketing users can enter natural-language campaign instructions in the optional dashboard chat panel. The Express backend sends the instruction to Gemini for structured campaign extraction, creates a campaign and recommendations through the existing workflow, and links to the recommendation and asset pages.

Set `GEMINI_API_KEY` and `GEMINI_MODEL` to enable chat. If Gemini is unavailable or not configured, chat returns a clear server error rather than exposing credentials or running a separate workflow.

Chat endpoint:

```text
POST /api/chat/campaigns
```

Approval and launch actions always require explicit confirmation. Asset and launch APIs reject requests without `confirmed: true`, and the existing UI presents an explicit confirmation step.

Manual test:

1. Sign in as the Marketing demo user.
2. Enter: `Plan a webinar for the Online MBA on January 14 with a $4,000 budget.`
3. Review the extracted campaign brief and recommendations.
4. Confirm campaign plan approval.
5. Generate or refresh assets.
6. Confirm each asset approval separately.
7. Confirm the campaign launch summary.

## Render deployment entry point

The backend build emits `backend/dist/index.js`, matching the production start command:

```json
"start": "node dist/index.js"
```

Ensure Render uses `backend` as the root directory and sets `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGINS`, and the remaining environment variables.

## Manual authentication test

1. Start MongoDB and the backend.
2. Run `npm run seed:dev --prefix backend`.
3. Log in using the marketing demo user with an HTTP client that stores cookies.
4. Request `/api/auth/me` and confirm the marketing user is returned.
5. Request `POST /api/campaigns` and confirm HTTP `201`.
6. Log in as the admissions demo user.
7. Request `GET /api/campaigns` and confirm HTTP `403`.
8. Request `/api/auth/me` without a cookie or bearer token and confirm HTTP `401`.
9. Request `/api/auth/logout` and confirm the cookie is cleared.
