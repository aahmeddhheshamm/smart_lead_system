import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database.types'

// The only Supabase client in the app. It uses the public anon/publishable key:
// every request carries the user's JWT and the database enforces RLS, triggers and RPC checks.
// Never put the service_role key in a VITE_* variable — Vite ships those to the browser.

const env = (import.meta as any).env ?? {}

export const SUPABASE_URL: string = env.VITE_SUPABASE_URL ?? ''
const SUPABASE_ANON_KEY: string = env.VITE_SUPABASE_ANON_KEY ?? ''

export const isSupabaseConfigured = !!SUPABASE_URL && !!SUPABASE_ANON_KEY

if (!isSupabaseConfigured && env.MODE !== 'test') {
  console.error('VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be set (see .env.example).')
}

export const supabase: SupabaseClient<Database> = createClient<Database>(
  SUPABASE_URL || 'http://localhost:54321',
  SUPABASE_ANON_KEY || 'missing-anon-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      // password-reset links land on /reset-password with the recovery session in the URL
      detectSessionInUrl: true,
      flowType: 'pkce',
      storageKey: 'smartlead.auth',
    },
  },
)
