# Security

The database is the security boundary. The frontend's job is to never weaken it and to avoid leaking data on the device.

## Keys and configuration

- The browser uses the Supabase **anon** key only (`VITE_SUPABASE_ANON_KEY`). It is public by design; RLS decides access.
- The `service_role` key, database passwords and SMTP credentials never go in this repository, in `.env`, or in any `VITE_` variable. `.env` is git-ignored; `.env.example` lists names only.

## Authorization

- Every table has RLS; writes go through column grants, triggers or RPCs that check the caller's membership and role (see the backend `docs/authorization-matrix.md`).
- Hidden buttons and route permissions (`src/config/permissions.ts`, `src/app/router/guards.ts`) are conveniences. A user who calls the API directly gets the same answer the database gives everyone.
- A read-only subscription is enforced by the database (`SUBSCRIPTION_INACTIVE`); the UI only disables actions early.

## Data on the device

- Sessions use PKCE and are stored by Supabase Auth under `smartlead.auth`.
- Sign-out (and any `SIGNED_OUT` event) clears the Vue Query cache, the active-workspace key and every `smartlead.*` session-storage key. The E2E suite checks this.
- The service worker caches the static app only; API responses are never cached.
- Lead filters live in session storage (cleared with the tab and on sign-out), never in URLs, so customer names and phones do not end up in browser history, logs or referrers. Lead pages use the lead id only.

## Output and input

- User text (notes, lead fields, activity bodies) is rendered as text. `v-html` is banned by lint rule.
- Form validation mirrors the database constraints to help users; the database validates everything again.
- Post-login redirects accept same-app paths only (`safeRedirect`), so links cannot redirect to other sites.
- External links (`wa.me`) open with `rel="noopener noreferrer"`.

## Logging

- No `console.log` in source (lint rule). Errors are shown as translated messages for a code; passwords, tokens, payloads and lead data are not logged.

## Destructive actions

Archive, restore, revoke invitation, deactivate member, delete note and role changes all ask for confirmation. Leads and stages are never deleted.

## Invitations

Invitation tokens are 64 hex characters, stored hashed by the backend; `token_hash` is never selected. The accept link appears once, after the invitation is created, with a note to share it privately.

## Dependencies

`npm audit --omit=dev` (what ships to browsers) reports no vulnerabilities. The full `npm audit` lists moderate advisories in build and test tooling only (Workbox's `glob`/`minimatch` via vite-plugin-pwa, `js-beautify` via @vue/test-utils); their suggested fixes are major downgrades, so they are tracked rather than forced. Re-run both before each release.
