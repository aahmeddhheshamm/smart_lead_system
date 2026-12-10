# Smart Lead CRM: web app

Multi-tenant SaaS CRM for real-estate sales teams in Egypt and the Gulf. Agents capture every lead, keep each one on a scheduled next step, and move it through the sales pipeline; managers see who owns what and what converts.

This repository is the **frontend**: a Vue 3 progressive web app in Arabic and English (with right-to-left layout). The backend is the sibling project [`smart_lead_crm_backend`](../smart_lead_crm_backend): Supabase (Postgres, Row Level Security, RPCs, Edge Functions). The browser talks to Supabase directly with the public anon key; every permission is enforced by the database.

## V1 scope

| Area | What users can do |
| --- | --- |
| Accounts and workspaces | Register, sign in, reset password, create a workspace (starts a 14-day trial), switch workspace |
| Team | Invite managers and agents by link, change roles, deactivate members (reassigning their work), reactivate |
| Leads | Create with duplicate-phone check, edit property requirements, assign, archive/restore, search, filter, sort, paginate |
| Pipeline | Kanban board with drag and drop and a keyboard "Move" button; Lost needs a reason, Won can take a deal value |
| Tasks and follow-ups | Today, overdue, upcoming and completed views; snooze; complete/reopen; team view for owners and managers |
| Notes and timeline | Plain-text notes, manual interaction log, system activity history per lead |
| Dashboard | Active, new, won and lost leads, overdue follow-ups, conversion rate, leads by stage, source and agent |
| Settings | Profile and password, workspace details (owner), pipeline stages (owner), lead sources (owner, manager), subscription and usage (read-only), audit log (owner) |
| App | Installable PWA, offline notice, update prompt; Arabic/English with RTL/LTR |

Not in V1: marketplace, property inventory, WhatsApp Business API, Facebook/Instagram lead ads, AI features, native apps, payments, CSV import/export, in-app notifications. See [docs/INTEGRATION.md](docs/INTEGRATION.md) for what the backend does not expose yet.

## Requirements

- Node.js 20 or newer
- The backend running locally (`supabase start` in `smart_lead_crm_backend`, which needs Docker), or a hosted Supabase project with the backend migrations applied

## Setup

```bash
npm install
cp .env.example .env
```

Fill in `.env` from `supabase status` in the backend folder:

| Variable | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | API URL, `http://127.0.0.1:54321` locally |
| `VITE_SUPABASE_ANON_KEY` | the **anon** key |

Only the anon key belongs in the frontend. Never put the `service_role` key, a database password or any other secret in a `VITE_` variable: Vite bundles them into public JavaScript.

For password-reset and sign-up links to come back to the app, the backend's Auth settings must allow this app's URL (see [docs/INTEGRATION.md](docs/INTEGRATION.md#auth-redirect-urls)).

## Run

```bash
npm run dev        # http://localhost:5173
```

Open `/register`, create an account and a workspace. Locally, e-mail confirmation is off and invitation e-mails are not sent: the invite dialog shows the link to share.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server (bundles the icon set first) |
| `npm run build` | Type-check, then production build into `dist/` |
| `npm run preview` | Serve the production build |
| `npm run type-check` | `vue-tsc` in strict mode |
| `npm run lint` | ESLint (Vue + TypeScript) |
| `npm test` | Unit and component tests (Vitest) |
| `npm run test:e2e` | End-to-end tests (Playwright) against the Supabase in `.env` |
| `npm run types:sync` | Copy `types/database.types.ts` from the backend after it regenerates them |
| `npm run pwa:icons` | Re-render the PWA PNG icons from the brand mark |

First E2E run: `npx playwright install chromium`.

## Project structure

```text
src/
  app/            router (routes, guards), Vue Query client, PWA registration
  services/
    supabase/     the single Supabase client (anon key, PKCE)
    api/          typed service layer: one file per backend area, error mapping
  store/auth.ts   session, profile, organizations, role, subscription (Pinia)
  config/         role → permission map (mirrors the backend authorization matrix)
  modules/        one folder per screen: auth, onboarding, dashboard, leads, pipeline,
                  tasks, team, settings, activities
  components/     shared UI: form fields, dialogs, states, layout pieces
  composables/    lookups (stages, sources, members), locale, authorization, errors
  locales/        en.json, ar.json
  types/          generated database types + domain types
tests/
  unit/           Vitest
  e2e/            Playwright
scripts/          type sync, icon bundling, PWA icon rendering
docs/             architecture, integration contract, security, testing, deployment, user guide
```

## Deploy

`npm run build` produces a static site in `dist/`. Host it on any static host (Netlify, Vercel, Cloudflare Pages, S3 + CloudFront) with an SPA fallback to `index.html`. Full steps, headers and the backend settings to change are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Backend integration and known gaps](docs/INTEGRATION.md)
- [Security](docs/SECURITY.md)
- [Testing](docs/TESTING.md)
- [Deployment](docs/DEPLOYMENT.md)
- [User guide](docs/USER_GUIDE.md)
