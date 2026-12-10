# Testing

| Level | Tool | Command | Needs backend |
| --- | --- | --- | --- |
| Types | vue-tsc (strict) | `npm run type-check` | no |
| Lint | ESLint flat config | `npm run lint` | no |
| Unit and component | Vitest + Vue Test Utils (jsdom) | `npm test` | no |
| End to end | Playwright | `npm run test:e2e` | yes (Supabase from `.env`) |

## Unit and component tests (`tests/unit`)

- `guards.spec.ts`: route rules (public, guest-only, onboarding, offline, permissions, safe redirects)
- `permissions.spec.ts`: role → permission map, invitable and manageable roles
- `errors.spec.ts`: backend and Postgres error mapping, no raw database text
- `leads.spec.ts`: lead schema (phone, budget range, limits), form → payload, filters in session storage
- `utils.spec.ts`: phone helpers (Arabic-Indic digits, WhatsApp only for E.164), subscription write rule
- `board.spec.ts`: pipeline move and rollback to the exact original position
- `timeline-and-locales.spec.ts`: activity descriptions, identical en/ar keys, every used key exists, RTL switch
- `components.spec.ts`: state blocks, quick actions, store permissions, read-only subscription, sign-out cleanup
- `assets.spec.ts`: bundled icon set covers every icon used

## End-to-end tests (`tests/e2e`)

`crm.spec.ts` runs one owner journey in order: register → create workspace → create a lead (Arabic-Indic phone, normalised to E.164 by the backend) → add a note (rendered as text, not HTML) → change stage → Lost requires a reason → complete the follow-up on the Tasks page → switch to Arabic (RTL) and back → sign out (tenant data cleared, routes protected) → sign in again → wrong password message.

`mobile.spec.ts` runs on a desktop and a phone viewport: no horizontal overflow on login in both languages, signed-out redirect, and no requests to the public icon API.

### Running

```bash
# backend
cd ../smart_lead_crm_backend && supabase start
# frontend
npx playwright install chromium   # first time
npm run test:e2e
```

Playwright starts the dev server itself (or reuses one on port 5173). Each run registers one new user and workspace with a unique e-mail; it does not read or change existing data. Local Auth allows 30 sign-ups per 5 minutes per IP, enough for repeated runs.

## Manual checks before a release

- Invite flow with two browsers: owner invites an agent, the agent registers from the link, the agent sees only their leads.
- Expired subscription (set it with the backend admin function): banner shows, write actions are disabled, reads still work.
- Install the PWA on Android and iOS; go offline and confirm the offline notice.
