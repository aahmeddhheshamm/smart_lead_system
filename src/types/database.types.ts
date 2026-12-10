
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "activities": {
                  Row: {
                    "actor_id": string | null,"body": string | null,"created_at": string,"id": string,"lead_id": string,"metadata": NonNullable<Json>,"organization_id": string,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"body"?: string | null,"created_at"?: string,"id"?: string,"lead_id": string,"metadata"?: NonNullable<Json>,"organization_id": string,"type": string
                  }
                  Update: {
                    "actor_id"?: string | null,"body"?: string | null,"created_at"?: string,"id"?: string,"lead_id"?: string,"metadata"?: NonNullable<Json>,"organization_id"?: string,"type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "activities_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activities_lead_fk"
      columns: ["organization_id","lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "activities_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"audit_logs": {
                  Row: {
                    "action": string,"actor_id": string | null,"created_at": string,"entity_id": string | null,"entity_type": string,"id": string,"metadata": NonNullable<Json>,"organization_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"created_at"?: string,"entity_id"?: string | null,"entity_type": string,"id"?: string,"metadata"?: NonNullable<Json>,"organization_id": string
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"created_at"?: string,"entity_id"?: string | null,"entity_type"?: string,"id"?: string,"metadata"?: NonNullable<Json>,"organization_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "audit_logs_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "audit_logs_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"automation_events": {
                  Row: {
                    "attempts": number,"available_at": string,"created_at": string,"id": number,"last_error": string | null,"lead_id": string | null,"locked_at": string | null,"organization_id": string,"payload": NonNullable<Json>,"processed_at": string | null,"result": Json | null,"status": string,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"available_at"?: string,"created_at"?: string,"id"?: never,"last_error"?: string | null,"lead_id"?: string | null,"locked_at"?: string | null,"organization_id": string,"payload"?: NonNullable<Json>,"processed_at"?: string | null,"result"?: Json | null,"status"?: string,"type": string
                  }
                  Update: {
                    "attempts"?: number,"available_at"?: string,"created_at"?: string,"id"?: never,"last_error"?: string | null,"lead_id"?: string | null,"locked_at"?: string | null,"organization_id"?: string,"payload"?: NonNullable<Json>,"processed_at"?: string | null,"result"?: Json | null,"status"?: string,"type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "automation_events_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"automation_runs": {
                  Row: {
                    "created_at": string,"error": string | null,"event_id": number | null,"execution_id": string | null,"id": number,"lead_id": string | null,"organization_id": string | null,"status": string,"summary": NonNullable<Json>,"workflow": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"error"?: string | null,"event_id"?: number | null,"execution_id"?: string | null,"id"?: never,"lead_id"?: string | null,"organization_id"?: string | null,"status": string,"summary"?: NonNullable<Json>,"workflow": string
                  }
                  Update: {
                    "created_at"?: string,"error"?: string | null,"event_id"?: number | null,"execution_id"?: string | null,"id"?: never,"lead_id"?: string | null,"organization_id"?: string | null,"status"?: string,"summary"?: NonNullable<Json>,"workflow"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "automation_runs_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "automation_events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "automation_runs_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"automation_settings": {
                  Row: {
                    "assignment_strategy": string,"auto_assign_enabled": boolean,"created_at": string,"daily_report_enabled": boolean,"daily_report_hour": number,"email_notifications_enabled": boolean,"first_contact_minutes": number,"first_contact_task_enabled": boolean,"intake_enabled": boolean,"intake_key_hash": string | null,"intake_key_hint": string | null,"intake_source_id": string | null,"last_assigned_user_id": string | null,"last_daily_report_on": string | null,"organization_id": string,"scoring_enabled": boolean,"sla_alert_enabled": boolean,"sla_minutes": number,"stale_days": number,"stale_lead_enabled": boolean,"task_reminders_enabled": boolean,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "assignment_strategy"?: string,"auto_assign_enabled"?: boolean,"created_at"?: string,"daily_report_enabled"?: boolean,"daily_report_hour"?: number,"email_notifications_enabled"?: boolean,"first_contact_minutes"?: number,"first_contact_task_enabled"?: boolean,"intake_enabled"?: boolean,"intake_key_hash"?: string | null,"intake_key_hint"?: string | null,"intake_source_id"?: string | null,"last_assigned_user_id"?: string | null,"last_daily_report_on"?: string | null,"organization_id": string,"scoring_enabled"?: boolean,"sla_alert_enabled"?: boolean,"sla_minutes"?: number,"stale_days"?: number,"stale_lead_enabled"?: boolean,"task_reminders_enabled"?: boolean,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "assignment_strategy"?: string,"auto_assign_enabled"?: boolean,"created_at"?: string,"daily_report_enabled"?: boolean,"daily_report_hour"?: number,"email_notifications_enabled"?: boolean,"first_contact_minutes"?: number,"first_contact_task_enabled"?: boolean,"intake_enabled"?: boolean,"intake_key_hash"?: string | null,"intake_key_hint"?: string | null,"intake_source_id"?: string | null,"last_assigned_user_id"?: string | null,"last_daily_report_on"?: string | null,"organization_id"?: string,"scoring_enabled"?: boolean,"sla_alert_enabled"?: boolean,"sla_minutes"?: number,"stale_days"?: number,"stale_lead_enabled"?: boolean,"task_reminders_enabled"?: boolean,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "automation_settings_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: true
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "automation_settings_source_fk"
      columns: ["organization_id","intake_source_id"]
isOneToOne: false
      referencedRelation: "lead_sources"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "automation_settings_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"invitations": {
                  Row: {
                    "accepted_at": string | null,"accepted_by": string | null,"created_at": string,"email": string,"expires_at": string,"id": string,"invited_by": string,"organization_id": string,"role": string,"status": string,"token_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"accepted_by"?: string | null,"created_at"?: string,"email": string,"expires_at": string,"id"?: string,"invited_by": string,"organization_id": string,"role": string,"status"?: string,"token_hash": string
                  }
                  Update: {
                    "accepted_at"?: string | null,"accepted_by"?: string | null,"created_at"?: string,"email"?: string,"expires_at"?: string,"id"?: string,"invited_by"?: string,"organization_id"?: string,"role"?: string,"status"?: string,"token_hash"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invitations_accepted_by_fkey"
      columns: ["accepted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invitations_invited_by_fkey"
      columns: ["invited_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invitations_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"lead_insights": {
                  Row: {
                    "created_at": string,"id": string,"lead_id": string,"model": string,"next_action": string | null,"organization_id": string,"score": number,"signals": NonNullable<Json>,"summary": string | null,"temperature": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"lead_id": string,"model": string,"next_action"?: string | null,"organization_id": string,"score": number,"signals"?: NonNullable<Json>,"summary"?: string | null,"temperature": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"lead_id"?: string,"model"?: string,"next_action"?: string | null,"organization_id"?: string,"score"?: number,"signals"?: NonNullable<Json>,"summary"?: string | null,"temperature"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lead_insights_lead_fk"
      columns: ["organization_id","lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "lead_insights_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"lead_sources": {
                  Row: {
                    "created_at": string,"id": string,"is_active": boolean,"key": string | null,"name": string,"organization_id": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"is_active"?: boolean,"key"?: string | null,"name": string,"organization_id": string,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"is_active"?: boolean,"key"?: string | null,"name"?: string,"organization_id"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lead_sources_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"leads": {
                  Row: {
                    "archived_at": string | null,"assigned_to": string | null,"bedrooms": number | null,"budget_max": number | null,"budget_min": number | null,"closed_at": string | null,"created_at": string,"created_by": string,"deal_value": number | null,"description": string | null,"email": string | null,"expected_delivery_date": string | null,"full_name": string,"id": string,"lost_note": string | null,"lost_reason": string | null,"next_follow_up_at": string | null,"organization_id": string,"phone": string,"phone_normalized": string,"preferred_locations": (string)[],"property_type": string | null,"purpose": string | null,"source_id": string | null,"stage_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"assigned_to"?: string | null,"bedrooms"?: number | null,"budget_max"?: number | null,"budget_min"?: number | null,"closed_at"?: string | null,"created_at"?: string,"created_by": string,"deal_value"?: number | null,"description"?: string | null,"email"?: string | null,"expected_delivery_date"?: string | null,"full_name": string,"id"?: string,"lost_note"?: string | null,"lost_reason"?: string | null,"next_follow_up_at"?: string | null,"organization_id": string,"phone": string,"phone_normalized": string,"preferred_locations"?: (string)[],"property_type"?: string | null,"purpose"?: string | null,"source_id"?: string | null,"stage_id": string,"updated_at"?: string
                  }
                  Update: {
                    "archived_at"?: string | null,"assigned_to"?: string | null,"bedrooms"?: number | null,"budget_max"?: number | null,"budget_min"?: number | null,"closed_at"?: string | null,"created_at"?: string,"created_by"?: string,"deal_value"?: number | null,"description"?: string | null,"email"?: string | null,"expected_delivery_date"?: string | null,"full_name"?: string,"id"?: string,"lost_note"?: string | null,"lost_reason"?: string | null,"next_follow_up_at"?: string | null,"organization_id"?: string,"phone"?: string,"phone_normalized"?: string,"preferred_locations"?: (string)[],"property_type"?: string | null,"purpose"?: string | null,"source_id"?: string | null,"stage_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "leads_assignee_fk"
      columns: ["organization_id","assigned_to"]
isOneToOne: false
      referencedRelation: "memberships"
      referencedColumns: ["organization_id","user_id"]
    },{
      foreignKeyName: "leads_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "leads_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "leads_source_fk"
      columns: ["organization_id","source_id"]
isOneToOne: false
      referencedRelation: "lead_sources"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "leads_stage_fk"
      columns: ["organization_id","stage_id"]
isOneToOne: false
      referencedRelation: "pipeline_stages"
      referencedColumns: ["organization_id","id"]
    }
                  ]
                },"memberships": {
                  Row: {
                    "created_at": string,"id": string,"invited_by": string | null,"joined_at": string | null,"organization_id": string,"role": string,"status": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"invited_by"?: string | null,"joined_at"?: string | null,"organization_id": string,"role": string,"status"?: string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"invited_by"?: string | null,"joined_at"?: string | null,"organization_id"?: string,"role"?: string,"status"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "memberships_invited_by_fkey"
      columns: ["invited_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "memberships_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "memberships_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notes": {
                  Row: {
                    "author_id": string,"body": string,"created_at": string,"id": string,"lead_id": string,"organization_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string,"body": string,"created_at"?: string,"id"?: string,"lead_id": string,"organization_id": string,"updated_at"?: string
                  }
                  Update: {
                    "author_id"?: string,"body"?: string,"created_at"?: string,"id"?: string,"lead_id"?: string,"organization_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notes_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notes_lead_fk"
      columns: ["organization_id","lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "notes_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "body": string | null,"created_at": string,"data": NonNullable<Json>,"dedupe_key": string | null,"id": string,"organization_id": string,"read_at": string | null,"title": string,"type": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string | null,"created_at"?: string,"data"?: NonNullable<Json>,"dedupe_key"?: string | null,"id"?: string,"organization_id": string,"read_at"?: string | null,"title": string,"type": string,"user_id": string
                  }
                  Update: {
                    "body"?: string | null,"created_at"?: string,"data"?: NonNullable<Json>,"dedupe_key"?: string | null,"id"?: string,"organization_id"?: string,"read_at"?: string | null,"title"?: string,"type"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"organizations": {
                  Row: {
                    "created_at": string,"created_by": string | null,"default_locale": string,"id": string,"name": string,"slug": string | null,"timezone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"default_locale"?: string,"id"?: string,"name": string,"slug"?: string | null,"timezone"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"default_locale"?: string,"id"?: string,"name"?: string,"slug"?: string | null,"timezone"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "organizations_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"pipeline_stages": {
                  Row: {
                    "created_at": string,"id": string,"is_active": boolean,"is_lost": boolean,"is_won": boolean,"key": string,"name": string,"organization_id": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"is_active"?: boolean,"is_lost"?: boolean,"is_won"?: boolean,"key": string,"name": string,"organization_id": string,"sort_order": number,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"is_active"?: boolean,"is_lost"?: boolean,"is_won"?: boolean,"key"?: string,"name"?: string,"organization_id"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "pipeline_stages_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"plans": {
                  Row: {
                    "created_at": string,"is_active": boolean,"key": string,"max_leads": number,"max_users": number,"name": string,"price_egp": number,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"is_active"?: boolean,"key": string,"max_leads": number,"max_users": number,"name": string,"price_egp": number,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"is_active"?: boolean,"key"?: string,"max_leads"?: number,"max_users"?: number,"name"?: string,"price_egp"?: number,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"full_name": string | null,"id": string,"phone": string | null,"preferred_locale": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"full_name"?: string | null,"id": string,"phone"?: string | null,"preferred_locale"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"full_name"?: string | null,"id"?: string,"phone"?: string | null,"preferred_locale"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"subscriptions": {
                  Row: {
                    "activated_at": string | null,"created_at": string,"current_period_end": string | null,"current_period_start": string | null,"id": string,"max_leads": number,"max_users": number,"organization_id": string,"plan_key": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activated_at"?: string | null,"created_at"?: string,"current_period_end"?: string | null,"current_period_start"?: string | null,"id"?: string,"max_leads": number,"max_users": number,"organization_id": string,"plan_key": string,"status": string,"updated_at"?: string
                  }
                  Update: {
                    "activated_at"?: string | null,"created_at"?: string,"current_period_end"?: string | null,"current_period_start"?: string | null,"id"?: string,"max_leads"?: number,"max_users"?: number,"organization_id"?: string,"plan_key"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "subscriptions_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: true
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "subscriptions_plan_key_fkey"
      columns: ["plan_key"]
isOneToOne: false
      referencedRelation: "plans"
      referencedColumns: ["key"]
    }
                  ]
                },"tasks": {
                  Row: {
                    "assigned_to": string,"automation_key": string | null,"completed_at": string | null,"created_at": string,"created_by": string,"description": string | null,"due_at": string,"id": string,"lead_id": string,"organization_id": string,"priority": string,"status": string,"title": string,"type": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_to": string,"automation_key"?: string | null,"completed_at"?: string | null,"created_at"?: string,"created_by": string,"description"?: string | null,"due_at": string,"id"?: string,"lead_id": string,"organization_id": string,"priority"?: string,"status"?: string,"title": string,"type": string,"updated_at"?: string
                  }
                  Update: {
                    "assigned_to"?: string,"automation_key"?: string | null,"completed_at"?: string | null,"created_at"?: string,"created_by"?: string,"description"?: string | null,"due_at"?: string,"id"?: string,"lead_id"?: string,"organization_id"?: string,"priority"?: string,"status"?: string,"title"?: string,"type"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tasks_assignee_fk"
      columns: ["organization_id","assigned_to"]
isOneToOne: false
      referencedRelation: "memberships"
      referencedColumns: ["organization_id","user_id"]
    },{
      foreignKeyName: "tasks_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tasks_lead_fk"
      columns: ["organization_id","lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "tasks_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "accept_invitation":
{ Args: { "p_token": string }; Returns: Json
                           },
"admin_set_subscription":
{ Args: { "p_admin_user_id"?: string,"p_current_period_end"?: string,"p_current_period_start"?: string,"p_max_leads"?: number,"p_max_users"?: number,"p_organization_id": string,"p_plan_key": string,"p_status": string }; Returns: {
              "activated_at": string | null,
"created_at": string,
"current_period_end": string | null,
"current_period_start": string | null,
"id": string,
"max_leads": number,
"max_users": number,
"organization_id": string,
"plan_key": string,
"status": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "subscriptions"
        isOneToOne: true
        isSetofReturn: false
      } },
"archive_lead":
{ Args: { "p_lead_id": string }; Returns: {
              "archived_at": string | null,
"assigned_to": string | null,
"bedrooms": number | null,
"budget_max": number | null,
"budget_min": number | null,
"closed_at": string | null,
"created_at": string,
"created_by": string,
"deal_value": number | null,
"description": string | null,
"email": string | null,
"expected_delivery_date": string | null,
"full_name": string,
"id": string,
"lost_note": string | null,
"lost_reason": string | null,
"next_follow_up_at": string | null,
"organization_id": string,
"phone": string,
"phone_normalized": string,
"preferred_locations": (string)[],
"property_type": string | null,
"purpose": string | null,
"source_id": string | null,
"stage_id": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "leads"
        isOneToOne: true
        isSetofReturn: false
      } },
"assign_lead":
{ Args: { "p_lead_id": string,"p_user_id": string }; Returns: {
              "archived_at": string | null,
"assigned_to": string | null,
"bedrooms": number | null,
"budget_max": number | null,
"budget_min": number | null,
"closed_at": string | null,
"created_at": string,
"created_by": string,
"deal_value": number | null,
"description": string | null,
"email": string | null,
"expected_delivery_date": string | null,
"full_name": string,
"id": string,
"lost_note": string | null,
"lost_reason": string | null,
"next_follow_up_at": string | null,
"organization_id": string,
"phone": string,
"phone_normalized": string,
"preferred_locations": (string)[],
"property_type": string | null,
"purpose": string | null,
"source_id": string | null,
"stage_id": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "leads"
        isOneToOne: true
        isSetofReturn: false
      } },
"automation_assign_lead":
{ Args: { "p_lead_id": string }; Returns: Json
                           },
"automation_claim_events":
{ Args: { "p_event_id"?: number,"p_limit"?: number }; Returns: Json
                           },
"automation_clear_lead_tasks":
{ Args: { "p_lead_id": string }; Returns: Json
                           },
"automation_complete_event":
{ Args: { "p_error"?: string,"p_event_id": number,"p_execution_id"?: string,"p_result"?: Json,"p_status": string,"p_workflow"?: string }; Returns: Json
                           },
"automation_create_task":
{ Args: { "p_assigned_to"?: string,"p_description"?: string,"p_due_in_minutes"?: number,"p_key": string,"p_lead_id": string,"p_priority"?: string,"p_title": string,"p_type"?: string }; Returns: Json
                           },
"automation_daily_reports_due":
{ Args: { "p_organization_id"?: string }; Returns: Json
                           },
"automation_follow_up_scan":
{ Args: { "p_limit"?: number }; Returns: Json
                           },
"automation_ingest_lead":
{ Args: { "p_intake_key": string,"p_lead": Json }; Returns: Json
                           },
"automation_log_run":
{ Args: { "p_error"?: string,"p_event_id"?: number,"p_execution_id"?: string,"p_lead_id"?: string,"p_organization_id"?: string,"p_status": string,"p_summary"?: Json,"p_workflow": string }; Returns: number
                           },
"automation_mark_report_sent":
{ Args: { "p_organization_id": string,"p_report_date": string }; Returns: undefined
                           },
"automation_notify":
{ Args: { "p_body"?: string,"p_data"?: Json,"p_dedupe_key"?: string,"p_organization_id": string,"p_roles"?: (string)[],"p_title": string,"p_type": string,"p_user_ids"?: (string)[] }; Returns: Json
                           },
"automation_save_lead_insight":
{ Args: { "p_lead_id": string,"p_model"?: string,"p_next_action"?: string,"p_score": number,"p_signals"?: Json,"p_summary"?: string,"p_temperature": string }; Returns: Json
                           },
"change_member_role":
{ Args: { "p_organization_id": string,"p_role": string,"p_user_id": string }; Returns: undefined
                           },
"create_invitation":
{ Args: { "p_email": string,"p_organization_id": string,"p_role": string }; Returns: Json
                           },
"create_lead":
{ Args: { "p_allow_duplicate"?: boolean,"p_lead": Json,"p_organization_id": string }; Returns: Json
                           },
"create_organization":
{ Args: { "p_default_locale"?: string,"p_name": string,"p_slug"?: string,"p_timezone"?: string }; Returns: {
              "created_at": string,
"created_by": string | null,
"default_locale": string,
"id": string,
"name": string,
"slug": string | null,
"timezone": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "organizations"
        isOneToOne: true
        isSetofReturn: false
      } },
"deactivate_member":
{ Args: { "p_organization_id": string,"p_reassign_to"?: string,"p_user_id": string }; Returns: Json
                           },
"find_duplicate_leads":
{ Args: { "p_exclude_lead_id"?: string,"p_organization_id": string,"p_phone": string }; Returns: Json
                           },
"get_dashboard_summary":
{ Args: { "p_from"?: string,"p_organization_id": string,"p_to"?: string }; Returns: Json
                           },
"move_lead_stage":
{ Args: { "p_deal_value"?: number,"p_lead_id": string,"p_lost_note"?: string,"p_lost_reason"?: string,"p_stage_id": string }; Returns: Json
                           },
"normalize_phone":
{ Args: { "p_phone": string }; Returns: string
                           },
"preview_invitation":
{ Args: { "p_token": string }; Returns: Json
                           },
"reactivate_member":
{ Args: { "p_organization_id": string,"p_user_id": string }; Returns: undefined
                           },
"reassign_member_work":
{ Args: { "p_from_user_id": string,"p_organization_id": string,"p_to_user_id": string }; Returns: Json
                           },
"request_lead_scoring":
{ Args: { "p_lead_id": string }; Returns: Json
                           },
"restore_lead":
{ Args: { "p_lead_id": string }; Returns: {
              "archived_at": string | null,
"assigned_to": string | null,
"bedrooms": number | null,
"budget_max": number | null,
"budget_min": number | null,
"closed_at": string | null,
"created_at": string,
"created_by": string,
"deal_value": number | null,
"description": string | null,
"email": string | null,
"expected_delivery_date": string | null,
"full_name": string,
"id": string,
"lost_note": string | null,
"lost_reason": string | null,
"next_follow_up_at": string | null,
"organization_id": string,
"phone": string,
"phone_normalized": string,
"preferred_locations": (string)[],
"property_type": string | null,
"purpose": string | null,
"source_id": string | null,
"stage_id": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "leads"
        isOneToOne: true
        isSetofReturn: false
      } },
"revoke_invitation":
{ Args: { "p_invitation_id": string }; Returns: undefined
                           },
"rotate_intake_key":
{ Args: { "p_organization_id": string }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
