// Client types derived from the generated Supabase schema (src/types/database.types.ts,
// synced from smart_lead_crm_backend with `npm run types:sync`). Column names stay snake_case
// so a schema change shows up here as a type error instead of a silent mapping bug.

import type { Database } from './database.types'

type PublicTables = Database['public']['Tables']
export type Row<T extends keyof PublicTables> = PublicTables[T]['Row']

export type ID = string
export type Locale = 'en' | 'ar'

/* ===================== Enums (language-neutral keys; labels come from i18n) ===================== */

export const ORGANIZATION_ROLES = ['owner', 'manager', 'agent'] as const
export type OrganizationRole = (typeof ORGANIZATION_ROLES)[number]

export const MEMBERSHIP_STATUSES = ['invited', 'active', 'deactivated'] as const
export type MembershipStatus = (typeof MEMBERSHIP_STATUSES)[number]

export const LEAD_PURPOSES = ['buy', 'rent'] as const
export type LeadPurpose = (typeof LEAD_PURPOSES)[number]

export const PROPERTY_TYPES = [
  'apartment', 'villa', 'townhouse', 'twin_house', 'duplex', 'penthouse', 'commercial', 'administrative', 'land', 'other',
] as const
export type PropertyType = (typeof PROPERTY_TYPES)[number]

export const LOST_REASONS = [
  'budget_mismatch', 'not_interested', 'unreachable', 'competitor', 'property_unavailable', 'duplicate', 'other',
] as const
export type LostReason = (typeof LOST_REASONS)[number]

export const TASK_TYPES = ['call', 'meeting', 'send_details', 'follow_up', 'other'] as const
export type TaskType = (typeof TASK_TYPES)[number]

export const TASK_PRIORITIES = ['low', 'medium', 'high'] as const
export type TaskPriority = (typeof TASK_PRIORITIES)[number]

export const TASK_STATUSES = ['pending', 'in_progress', 'completed'] as const
export type TaskStatus = (typeof TASK_STATUSES)[number]

export const SYSTEM_ACTIVITY_TYPES = [
  'created', 'updated', 'stage_changed', 'assigned', 'archived', 'restored',
  'task_created', 'task_completed', 'task_reopened', 'note_added',
] as const
// the only types a client may insert
export const MANUAL_ACTIVITY_TYPES = ['call', 'meeting', 'whatsapp', 'email', 'other'] as const
export type ManualActivityType = (typeof MANUAL_ACTIVITY_TYPES)[number]
export type ActivityType = (typeof SYSTEM_ACTIVITY_TYPES)[number] | ManualActivityType

export const SUBSCRIPTION_STATUSES = ['trial', 'active', 'past_due', 'cancelled', 'expired'] as const
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number]

export const INVITATION_STATUSES = ['pending', 'accepted', 'revoked', 'expired'] as const
export type InvitationStatus = (typeof INVITATION_STATUSES)[number]

/* ===================== Organization & access ===================== */

export type Organization = Row<'organizations'>
export type Profile = Row<'profiles'>
export type Membership = Omit<Row<'memberships'>, 'role' | 'status'> & { role: OrganizationRole; status: MembershipStatus }

// One organization the signed-in user can open (organization switcher)
export interface UserOrganization {
  role: OrganizationRole
  organization: Pick<Organization, 'id' | 'name' | 'default_locale' | 'timezone'>
}

// A teammate: membership + public profile. Profiles carry no e-mail (see docs/INTEGRATION.md).
export interface Member extends Membership {
  profile: Pick<Profile, 'id' | 'full_name' | 'phone'> | null
}

export type Invitation = Omit<Row<'invitations'>, 'token_hash' | 'role' | 'status'> & {
  role: Exclude<OrganizationRole, 'owner'>
  status: InvitationStatus
}

export interface InvitationPreview {
  organization_name: string
  role: OrganizationRole
  expires_at: string
  email_matches: boolean
}

export interface InviteResult {
  invitation_id: string
  email: string
  role: string
  expires_at: string
  accept_url: string
  email_sent: boolean
}

export type Plan = Row<'plans'>
export type Subscription = Omit<Row<'subscriptions'>, 'status'> & { status: SubscriptionStatus }
export type AuditLog = Row<'audit_logs'>

/* ===================== CRM ===================== */

export type PipelineStage = Row<'pipeline_stages'>
export type LeadSource = Row<'lead_sources'>

export type Lead = Omit<Row<'leads'>, 'purpose' | 'property_type' | 'lost_reason'> & {
  purpose: LeadPurpose | null
  property_type: PropertyType | null
  lost_reason: LostReason | null
}

// Client-editable lead fields (create_lead `p_lead` keys / leads update grant)
export interface LeadInput {
  full_name: string
  phone: string
  email?: string | null
  source_id?: string | null
  assigned_to?: string | null
  stage_id?: string | null
  purpose?: LeadPurpose | null
  property_type?: PropertyType | null
  preferred_locations?: string[]
  budget_min?: number | null
  budget_max?: number | null
  bedrooms?: number | null
  expected_delivery_date?: string | null
  description?: string | null
}

export interface DuplicateLead {
  id: string
  full_name: string
  stage_id: string
  assigned_to: string | null
  created_at: string
}

export interface DuplicateReport {
  phone_normalized: string
  total: number
  leads: DuplicateLead[]
}

export type Task = Omit<Row<'tasks'>, 'type' | 'priority' | 'status'> & {
  type: TaskType
  priority: TaskPriority
  status: TaskStatus
}

export type TaskWithLead = Task & { lead: Pick<Lead, 'id' | 'full_name' | 'phone'> | null }

export type TaskInput = {
  lead_id: string
  assigned_to: string
  title: string
  type: TaskType
  due_at: string
  priority: TaskPriority
  status?: TaskStatus
  description?: string | null
}

export type Note = Row<'notes'>
export type Activity = Omit<Row<'activities'>, 'type' | 'metadata'> & {
  type: ActivityType
  metadata: Record<string, any>
}

/* ===================== Dashboard ===================== */

export interface DashboardSummary {
  period: { from: string; to: string }
  scope: 'organization' | 'own'
  total_active_leads: number
  new_leads: number
  won_leads: number
  lost_leads: number
  overdue_follow_ups: number
  conversion_rate: number | null
  leads_by_stage: Array<{ stage_id: string; key: string; name: string; sort_order: number; is_won: boolean; is_lost: boolean; count: number }>
  leads_by_source: Array<{ source_id: string | null; name: string | null; count: number }>
  leads_by_agent?: Array<{ user_id: string; full_name: string | null; role: OrganizationRole; active_leads: number; new_leads: number; won_leads: number }>
}

/* ===================== Lists ===================== */

export interface Page<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
}

/* ===================== Automation (n8n) ===================== */

// Columns members may read (intake_key_hash and the round-robin cursor are server-only)
export const AUTOMATION_SETTINGS_COLUMNS =
  'organization_id, auto_assign_enabled, assignment_strategy, first_contact_task_enabled, first_contact_minutes, ' +
  'sla_alert_enabled, sla_minutes, stale_lead_enabled, stale_days, task_reminders_enabled, scoring_enabled, ' +
  'daily_report_enabled, daily_report_hour, email_notifications_enabled, intake_enabled, intake_source_id, ' +
  'intake_key_hint, updated_by, created_at, updated_at'

export const ASSIGNMENT_STRATEGIES = ['round_robin', 'least_loaded'] as const
export type AssignmentStrategy = (typeof ASSIGNMENT_STRATEGIES)[number]

export type AutomationSettings = Omit<
  Row<'automation_settings'>,
  'intake_key_hash' | 'last_assigned_user_id' | 'last_daily_report_on' | 'assignment_strategy'
> & { assignment_strategy: AssignmentStrategy }

export type AutomationSettingsPatch = Partial<
  Pick<
    AutomationSettings,
    | 'auto_assign_enabled' | 'assignment_strategy' | 'first_contact_task_enabled' | 'first_contact_minutes'
    | 'sla_alert_enabled' | 'sla_minutes' | 'stale_lead_enabled' | 'stale_days' | 'task_reminders_enabled'
    | 'scoring_enabled' | 'daily_report_enabled' | 'daily_report_hour' | 'email_notifications_enabled'
    | 'intake_enabled' | 'intake_source_id'
  >
>

export type AutomationRun = Omit<Row<'automation_runs'>, 'status' | 'summary'> & {
  status: 'success' | 'failed' | 'skipped'
  summary: Record<string, unknown>
}

export type LeadTemperature = 'hot' | 'warm' | 'cold'
export type LeadInsight = Omit<Row<'lead_insights'>, 'temperature' | 'signals'> & {
  temperature: LeadTemperature
  signals: string[]
}

export type AppNotification = Omit<Row<'notifications'>, 'data'> & { data: Record<string, any> }
