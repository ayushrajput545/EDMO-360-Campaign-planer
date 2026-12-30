# EDMO 360 – Campaign Planner

EDMO 360 Campaign Planner is an internal marketing campaign planning and management platform for creating, reviewing, validating, approving, and simulating the launch of university marketing campaigns.

The project includes campaign briefs, rule-based channel recommendations, editable campaign assets, server-side content validation, role-based access control, audit logging, simulated campaign launches, and an optional Gemini-powered natural-language chat interface.

## Live Demo & Walkthrough

- **Live Application:** [https://edmo-360-campaign-planer-qdp6.vercel.app]
- **YouTube Walkthrough:** [https://youtu.be/2g672E9vCWA]


## 1. Project Overview

EDMO 360 supports marketing teams through the following workflow:

1. Create a campaign brief.
2. Review four to six channel recommendations.
3. Allocate channel budgets and estimate registrations.
4. Generate or edit advertisement copy, landing page content, and registration form assets.
5. Validate campaign content against marketing and platform-specific rules.
6. Approve individual assets and campaign plans.
7. Simulate campaign launch without calling advertising platform APIs.

The platform includes MARKETING and ADMISSIONS roles. MARKETING users can access campaign planning workflows. ADMISSIONS users are denied campaign planner access.

## 2. Tech Stack

| Area | Technology |
| --- | --- |
| Frontend | Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui components, Lucide React |
| Backend | Node.js, Express.js, TypeScript |
| Database | MongoDB, Mongoose |
| Authentication | JWT, HTTP-only cookies, bcrypt |
| AI | Google Gemini SDK, offline Template Generator |

## 3. Key Features

- Campaign brief creation with event type, program, title, date, time, audience, registration goal, and budget.
- Six supported marketing channels:
  - Google Search Ads
  - Meta Ads
  - LinkedIn Ads
  - Retargeting Ads
  - Organic Social Media
  - Email Marketing
- Rule-based channel recommendations with configurable CPR values.
- Editable channel budgets and server-calculated estimated registrations.
- Generation of:
  - Advertisement Copy
  - Landing Page
  - Registration Form
- Editable assets with save, regenerate, approve, and reject actions.
- Server-side prohibited-claim validation.
- Google Search Ads limits:
  - Headline: 30 characters
  - Description: 90 characters
- Additional channel and asset character limits.
- Registration form email-consent validation.
- Asset-level approval and campaign plan approval.
- Campaign launch restrictions and simulated launch status.
- MARKETING and ADMISSIONS role enforcement.
- Server-generated audit logs.
- Optional natural-language campaign chat using Gemini.
- Activity log filtering and pagination.

## 4. Architecture

The repository is a monorepo containing separate frontend and backend applications.

```mermaid
flowchart LR
    Browser[Browser]
    Frontend[Next.js Frontend]
    API[Express REST API]
    Auth[JWT and RBAC Middleware]
    Services[Controllers and Services]
    Mongo[(MongoDB)]
    Gemini[Google Gemini API]
    Template[Offline Template Generator]

    Browser --> Frontend
    Frontend -->|HTTP with credentials| API
    API --> Auth
    Auth --> Services
    Services --> Mongo
    Services --> Gemini
    Services --> Template
```

The frontend uses typed API services and HTTP-only-cookie authentication. The backend owns campaign persistence, authorization, AI requests, validation, approval enforcement, and audit logging.

## 5. AI Text Generation

Both generation providers implement a common `TextGenerator` interface:

- `TemplateGenerator`: mandatory offline fallback/provider.
- `GeminiGenerator`: optional Gemini SDK provider.

Provider selection uses `TEXT_GENERATION_PROVIDER=template` or `TEXT_GENERATION_PROVIDER=gemini`.

- Gemini API calls occur only from the Express backend.
- `GEMINI_API_KEY` is read from backend environment variables.
- `GEMINI_MODEL` selects the Gemini model.
- Generated content is returned to the frontend through backend APIs.
- Gemini failures are handled with template fallback where the generation service is configured to fall back.

## 6. Validation and Security

The backend validation engine applies global and asset-specific rules:

- Rejects guaranteed admission and guaranteed outcome claims.
- Rejects fabricated ranking, accreditation, and certification claims.
- Applies Google Search Ads headline and description limits only to Google Search Ads.
- Applies configured character limits to all advertising asset types.
- Requires a registration form, email field, and explicitly identifiable email-consent checkbox.
- Revalidates the latest persisted content before approval.
- Rejects direct API approval requests containing invalid content.
- Requires explicit confirmation for campaign plan approval, asset approval, and campaign launch.

Security controls include:

- bcrypt password hashing.
- JWT authentication.
- HTTP-only cookies.
- CORS origin configuration.
- Helmet security headers.
- Backend MARKETING authorization.
- Frontend marketing-role UI gating.
- Backend-only AI credentials.

## 7. Setup and Installation

### Prerequisites

- Node.js 20 or later
- npm
- MongoDB or MongoDB Atlas
- Optional Google Gemini API key

### Clone

```bash
git clone <repository-url>
cd 360-Campaign-Planer
```

### Install dependencies

```bash
npm install
npm install --prefix frontend
npm install --prefix backend
```

### Configure environment

```bash
cp frontend/.env.example frontend/.env.local
cp backend/.env.example backend/.env
```

On Windows PowerShell:

```powershell
Copy-Item frontend/.env.example frontend/.env.local
Copy-Item backend/.env.example backend/.env
```

Configure MongoDB, JWT, CORS, and optional Gemini values in `backend/.env`.

### Start locally

Run both applications:

```bash
npm run dev
```

Or run separately:

```bash
npm run dev --prefix backend
npm run dev --prefix frontend
```

Local URLs:

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:5000`

## 8. Environment Variables

### Backend

Create `backend/.env`:

```env
PORT=5000
DATABASE_URL=mongodb://127.0.0.1:27017/edmo-360
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d
NODE_ENV=development
CORS_ORIGINS=http://localhost:3000
TEXT_GENERATION_PROVIDER=template
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.0-flash
```

## 9. API Documentation

All campaign routes require authentication and the MARKETING role.

| Method | Endpoint | Purpose | Authentication |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Register a user | Public |
| `POST` | `/api/auth/login` | Authenticate and set HTTP-only cookie | Public |
| `POST` | `/api/auth/logout` | Clear the session cookie | Public |
| `GET` | `/api/auth/me` | Return current authenticated user | JWT |
| `POST` | `/api/campaigns` | Create a campaign | MARKETING |
| `GET` | `/api/campaigns` | List campaigns | MARKETING |
| `GET` | `/api/campaigns/:id/recommendations` | Retrieve or generate recommendations | MARKETING |
| `POST` | `/api/campaigns/:id/recommendations` | Save selected budgets and channels | MARKETING |
| `POST` | `/api/campaigns/:id/approve` | Approve campaign plan; requires `confirmed: true` | MARKETING |
| `POST` | `/api/campaigns/:id/assets/generate` | Generate campaign assets | MARKETING |
| `GET` | `/api/campaigns/:id/assets` | Retrieve campaign assets | MARKETING |
| `POST` | `/api/campaigns/:id/assets/:assetId/regenerate` | Regenerate an asset | MARKETING |
| `PUT` | `/api/campaigns/:id/assets/:assetId` | Edit and save asset content | MARKETING |
| `POST` | `/api/campaigns/:id/assets/:assetId/approve` | Validate and approve an asset; requires `confirmed: true` | MARKETING |
| `POST` | `/api/campaigns/:id/assets/:assetId/reject` | Reject an asset | MARKETING |
| `POST` | `/api/campaigns/:id/launch` | Simulate launch; requires `confirmed: true` | MARKETING |
| `GET` | `/api/campaigns/activity` | Retrieve audit logs | MARKETING |
| `POST` | `/api/chat/campaigns` | Create a campaign from natural language | MARKETING |

Unauthenticated protected requests return `401`. Authenticated non-MARKETING requests return `403`.


## 10. Project Structure

```text
360-Campaign-Planer/
├── frontend/
│   ├── app/
│   │   ├── activity/
│   │   ├── campaign-drafts/
│   │   └── campaigns/
│   ├── components/
│   │   └── ui/
│   ├── hooks/
│   ├── lib/
│   ├── services/
│   └── types/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── scripts/
│   │   ├── services/
│   │   ├── types/
│   │   └── validation/
│   └── tests/
└── README.md
```

Important backend entry points:

- `backend/src/index.ts`
- `backend/src/routes/campaign.routes.ts`
- `backend/src/routes/chat.routes.ts`
- `backend/src/controllers/campaign.controller.ts`
- `backend/src/controllers/chat.controller.ts`

## 11. Assignment Requirements Coverage

| Requirement | Implementation |
| --- | --- |
| Separate frontend and backend | `frontend/` and `backend/` |
| Next.js App Router, TypeScript, Tailwind | Frontend application |
| Express REST backend | Backend routes and controllers |
| MongoDB/Mongoose | Campaign, User, GeneratedAsset, AuditLog models |
| Authentication | bcrypt, JWT, HTTP-only cookies |
| Role-based access | MARKETING and ADMISSIONS authorization |
| Campaign brief | Campaign brief form and Campaign model |
| Campaign recommendations | Rule-based recommendation service |
| Budget and registration calculations | Server-side recommendation calculations |
| Content generation | Template and Gemini providers |
| Asset editing and approval | Asset editor and approval APIs |
| Server-side validation | Global, Google Ads, and registration validation |
| Simulated launch | Campaign launch endpoint and launch summary |
| Audit logging | AuditLog model and activity logs |
| Optional AI chat | Gemini-backed campaign chat panel |

## 12. Design Decisions and Trade-offs

- Frontend and backend are separated to keep UI concerns isolated from authentication, persistence, validation, and AI credentials.
- A common `TextGenerator` interface allows template and Gemini providers to share the same generation contract.
- Template generation ensures core functionality remains available offline.
- Validation and approval gates are enforced in the backend so direct API requests cannot bypass rules.
- Campaign launch is simulated because no advertising platform integrations are part of the current scope.
- Gemini API credentials remain in backend environment variables and are never returned to the frontend.

## 13. Future Improvements

- Actual Meta, Google, and LinkedIn platform integrations.
- Campaign analytics and performance tracking.
- Asset scheduling and publishing.
- More advanced AI generation controls.
- Expanded audit-log search and export.
- Automated accessibility and end-to-end browser testing.
- Production monitoring and observability.

## 14. AI Disclosure

Google Gemini is used as an optional backend text-generation and natural-language campaign extraction provider. AI coding assistance was also used during implementation and documentation. All application behavior, content validation, approval rules, authorization, and launch restrictions remain implemented and enforced by the application code.

## 15. Local Development Demo Accounts

Development-only accounts:

- Marketing: `marketing@connected.example.edu` / `MarketingDemo!2026`
- Admissions: `admissions@connected.example.edu` / `AdmissionsDemo!2026`

Seed them with:

```bash
npm run seed:dev --prefix backend
```

These accounts are development-only and must not be used in production.

