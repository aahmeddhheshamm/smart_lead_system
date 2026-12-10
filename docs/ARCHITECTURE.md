# Architecture

## Stack

Vue 3 (Composition API, `<script setup>`), TypeScript (strict), Vite, Pinia, Vue Router, TanStack Vue Query, vee-validate + yup, vue-i18n, PrimeVue (dialogs and multi-selects only), Tailwind CSS, Supabase JS, vite-plugin-pwa. Tests: Vitest with Vue Test Utils, Playwright.

## Layers

```text
screens (src/modules/*)  ──▶  composables (lookups, authorization, locale, errors)
        │                               │
        ▼                               ▼
 Vue Query cache  ◀──────────  service layer (src/services/api/*)  ──▶  Supabase JS  ──▶  Supabase
        ▲                                                                   (anon key, RLS)
 Pinia auth store (session, profile, organizations, role, subscription)
```

- **Service layer** (`src/services/api`): the only code that calls Supabase. One module per backend area, typed with the generated database types, returning domain types from `src/types/domain.ts`. Every failure is converted to an `AppError` with a backend error code.
- **Server state** lives in Vue Query. Every query key starts with the entity and the organization id (`['leads', orgId, …]`), and the cache is cleared on sign-in, sign-out and workspace switch, so one workspace's data never shows in another.
- **Lookups** (`useStages`, `useSources`, `useMembers`) cache the small per-workspace lists used to show names for ids across tables, filters, the board and the timeline.
- **Auth store** (`src/store/auth.ts`): the signed-in user, their profile and workspaces, the active workspace, its subscription and the derived role and permissions. `clearClientState()` empties the query cache and every `smartlead.*` key in session storage.
- **Router guards** (`src/app/router/guards.ts`, pure and unit-tested): public pages, guest-only pages, onboarding when the user has no workspace, an offline page when the session cannot be restored without a connection, and permission checks per route.

## Screens

| Route | Screen |
| --- | --- |
| `/login`, `/register`, `/forgot-password`, `/reset-password` | Auth |
| `/invite/accept?token=…` | Accept an invitation (public; asks to sign in first) |
| `/onboarding` | Create the first workspace |
| `/dashboard` | KPIs, breakdowns, recent leads, upcoming follow-ups |
| `/leads`, `/leads/:id` | List and lead details |
| `/pipeline` | Kanban board |
| `/tasks` | Follow-ups and tasks |
| `/team` | Members and invitations |
| `/settings/:tab?` | Profile, workspace, pipeline, sources, subscription, audit log |

## Design decisions

- **Supabase directly from the browser.** The backend is designed for it: RLS on every table, business rules in triggers and RPCs. There is no custom API server to keep in sync.
- **The previous Django adapter and in-browser mock API were removed.** The backend moved to Supabase; the local Supabase stack replaces the mock for demos and tests. Git history keeps the old code.
- **Out-of-V1 modules were removed** (AI insights, automations, integrations, reports, notifications, CSV import/export): the V1 spec excludes them and the backend has no endpoints for them.
- **Filters are kept in session storage, not the URL**: a search term can be a customer's name or phone number.
- **Dates** are shown in the workspace time zone (`Intl` with the organization's `timezone`, Latin digits in both languages). `datetime-local` inputs use the device time zone; for teams in one country these are the same.
- **Light theme only** in V1, built on CSS variables (`src/assets/styles/_variables.scss`) and Tailwind tokens.
- **Icons are bundled** (`scripts/build-icons.mjs` writes the 65 Lucide icons in use to `src/assets/icons.json`), so they work offline and no request goes to a third-party icon API.

## Internationalisation

`src/locales/en.json` and `ar.json` have identical keys (a unit test enforces this and checks that every key used in the source exists). `applyLocale()` sets the i18n locale and `<html lang dir>`. Layout uses logical properties (`ms-`, `pe-`, `start-`, `text-start`) so RTL needs no separate styles. The user's choice is saved on their profile (`preferred_locale`) and applied at sign-in. Stored business data (names, notes, areas) is shown as entered, never translated.

## PWA

`vite-plugin-pwa` with `registerType: 'prompt'`: a new version shows "Update available"; installation is offered with a dismissible card. The service worker precaches the static build only. Supabase paths are excluded from the navigation fallback and there is no runtime caching, so lead, task, note and customer data is never stored by the service worker.
