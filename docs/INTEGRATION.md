# Backend integration

The app uses the Supabase project defined in `smart_lead_crm_backend` (migrations, RLS, RPCs, Edge Functions). Its contract is `docs/api-contract.md` in that repository; generated types are copied here with `npm run types:sync` into `src/types/database.types.ts`.

The browser connects with the **anon key** only. What a user can read or change is decided by Row Level Security, column grants, triggers and RPC checks in the database. The UI hides actions a role cannot take, as a convenience; it never relies on that for security.

## Where each feature talks to the backend

| Feature | Backend surface | Service |
| --- | --- | --- |
| Sign up, sign in, sign out, password reset | Supabase Auth (PKCE) | `authService` |
| Profile | `profiles` (own row) | `profileService` |
| Create workspace | RPC `create_organization` (seeds stages, sources, 14-day trial) | `organizationService.create` |
| Workspaces of the user | `memberships` + `organizations` | `organizationService.listMine` |
| Workspace settings | `organizations` update (owner) | `organizationService.update` |
| Members | `memberships` + `profiles` embed; RPCs `change_member_role`, `deactivate_member`, `reactivate_member`, `reassign_member_work` | `memberService` |
| Invitations | Edge Function `invite-member`; `invitations` (no `token_hash`); RPCs `revoke_invitation`, `preview_invitation`, `accept_invitation` | `invitationService` |
| Leads list and search | `leads` select with filters, exact count, range pagination | `leadService.list` |
| Create lead | RPC `create_lead` (duplicate warning, then `p_allow_duplicate`) | `leadService.create` |
| Duplicate check while typing | RPC `find_duplicate_leads` | `leadService.findDuplicates` |
| Edit lead | `leads` update of contact and requirement columns | `leadService.update` |
| Stage change | RPC `move_lead_stage` (lost reason, deal value) | `leadService.moveStage` |
| Assign | RPC `assign_lead` | `leadService.assign` |
| Archive / restore | RPCs `archive_lead`, `restore_lead` | `leadService.archive/restore` |
| Pipeline board | one `leads` query per active stage, with counts | `leadService.board` |
| Stages, sources | `pipeline_stages`, `lead_sources` | `pipelineService`, `sourceService` |
| Tasks | `tasks` with `lead` embed; insert, update, delete | `taskService` |
| Notes | `notes` | `noteService` |
| Timeline | `activities` (system rows from triggers, manual rows inserted) | `activityService` |
| Dashboard | RPC `get_dashboard_summary`; recent leads; upcoming tasks | `dashboardService` |
| Subscription and usage | `subscriptions` + `plans`; counts of members, pending invitations, active leads | `subscriptionService` |
| Audit log | `audit_logs` (owner) | `auditService` |
| Automations (Settings tab) | `automation_settings` (owner edits, manager reads); RPC `rotate_intake_key`; `automation_runs` | `automationService` |
| Lead score card | `lead_insights`; RPC `request_lead_scoring` | `automationService` |
| Notification bell | `notifications` (own rows, Realtime inserts) | `notificationService` |

## Errors

RPCs and triggers raise a stable code in the error message (`FORBIDDEN`, `VALIDATION_ERROR`, `DUPLICATE_LEAD_WARNING`, `SUBSCRIPTION_INACTIVE` and so on). `src/services/api/errors.ts` turns every failure into an `AppError` with one of those codes; raw Postgres codes are mapped too (`42501` → `FORBIDDEN`, `23514`/`23503`/`23502`/`22P02` → `VALIDATION_ERROR`, `PGRST116` → `NOT_FOUND`), and network failures become `NETWORK_ERROR`. Screens show the translated message for the code, never the database text.

Two errors carry details the UI uses:

- `DUPLICATE_LEAD_WARNING`: `{ phone_normalized, total, leads[] }`. The form lists the leads the user can see and offers "Create anyway".
- `VALIDATION_ERROR` from `deactivate_member`: `{ leads, open_tasks }`. The dialog asks who takes the work over and retries with `p_reassign_to`.

## Rules the UI mirrors (the database enforces them)

- **Roles**: owner (everything), manager (all leads and tasks, manages agents and lead sources), agent (leads assigned to them, plus unassigned leads they created). Map in `src/config/permissions.ts`.
- **Read-only subscription**: trial and active can write until the period ends; `past_due` has a 7-day grace period; `cancelled` and `expired` are read-only. The app shows a banner and disables write actions (`subscriptionAllowsWrites`); the database answers `SUBSCRIPTION_INACTIVE` anyway.
- **Leads are archived, never deleted.** Moving to Lost needs a reason; Won and Lost set `closed_at`.
- **Next follow-up** on a lead is computed by the database from its open tasks; open tasks follow a lead when it is reassigned.
- **Phones** are normalised to E.164 by the database (`phone_normalized`, Egypt by default). The WhatsApp link uses only that value, so the client never guesses a country code.
- **Default stages and sources** are created in the workspace language. The UI translates one by its key only while its stored name is still the seeded name, so a renamed stage keeps its new name.
- **Activity metadata** holds ids and field names, never values; the timeline resolves names from cached stages, sources and members.

## Known gaps and mismatches

These are differences between what the product spec asks for and what the backend exposes today. The frontend does not invent endpoints or tables for them.

| # | Gap | Effect in the app | Backend change that would close it |
| --- | --- | --- | --- |
| M1 | ~~Nothing writes to `notifications`.~~ Closed: n8n creates them (migration 0008). | Bell in the header, live through Realtime. | — |
| M2 | The generated `Insert` type makes `tasks.created_by` (and `leads.created_by`) required, but clients have no grant on that column: a trigger fills it from `auth.uid()`. | `taskService.create` casts the insert payload; behaviour is correct. | Give the column a default (`auth.uid()`) so generated types mark it optional. |
| M3 | ~~Auth `site_url` pointed at port 3000.~~ Closed locally: `site_url` is `http://localhost:5173` and `/**` of the app is allowed. Hosted projects still need the production URL. | — | Set the production URL in the dashboard. |
| M4 | `profiles` has no e-mail and members' e-mails are not readable. | Team list shows names and phones, not e-mails. Pending invitations do show the invited e-mail. | A members view or RPC that returns e-mails to owners and managers. |
| M5 | `preview_invitation` requires a signed-in user. | The invitation page asks visitors to sign in or register before it can show the workspace name. | Allow a limited anonymous preview (workspace name and role only). |
| M6 | No CSV import or export endpoint. | Not offered in V1. | An Edge Function for bulk import with duplicate handling, and an export RPC that respects RLS. |
| M7 | No colour column on `pipeline_stages`. | Colours come from the stage key (default stages) or Won/Lost flags; custom stages are grey. | Optional `color` column. |
| M8 | Changing a plan needs the `admin-activate-subscription` function (platform admin only). | The subscription tab is read-only and tells owners to contact support. | Payment integration (out of V1 scope). |
| M9 | Locally, invitation e-mails are not sent (`email_sent: false`). | The invite dialog always shows the accept link to share, and says when no e-mail went out. | Configure SMTP for the Edge Function in each environment. |

## Automation (n8n)

n8n does the background work; the browser never calls it. The database writes every lead event to an outbox and pushes it to n8n, which calls service-role-only RPCs to assign leads, create follow-up tasks, store lead scores and create notifications (and e-mails). Design, setup and production notes: `smart_lead_crm_backend/docs/automation.md`. Local setup: `npm run n8n:setup` in the backend.

What the app shows:

- **Settings → Automations** (owner edits, manager reads): auto-assignment and strategy, first-contact task, SLA alert, stale-lead follow-ups, task reminders, scoring, daily report hour, e-mail on/off, website intake (key shown once, endpoint and example), and the recent run log.
- **Notification bell**: rendered from `type` + `data` in the reader's language (`notifications.types.*`); the stored English title is only a fallback.
- **Lead score** card on the lead page, with "Score again". Signals and the next step are keys translated in `insights.*`.
- Automated tasks carry `automation_key` and show an "Auto" badge. They are removed when the lead is closed; manual tasks are kept.

`VITE_N8N_INTAKE_URL` is the public intake endpoint shown to owners (browser-safe; the key authenticates each form post).

## Auth redirect URLs

In the backend `supabase/config.jsonc` (local) or the Supabase dashboard (hosted), under Auth:

- `site_url`: the web app URL, e.g. `http://localhost:5173` locally, `https://app.example.com` in production
- `additional_redirect_urls`: `http://localhost:5173/**` and `https://app.example.com/**`

The Edge Function `invite-member` builds accept links from its `APP_URL` secret (default `http://localhost:5173`). Set it to the production URL when deploying.

## Keeping types in sync

After a backend migration:

```bash
# in smart_lead_crm_backend
npm run gen:types
# here
npm run types:sync
npm run type-check
```
