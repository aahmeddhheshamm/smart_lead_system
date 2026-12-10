import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js'
import { supabase } from '@/services/supabase/client'
import { AppError, toAppError } from './errors'
import type { Locale } from '@/types/domain'

// Supabase Auth. Sessions are persisted and refreshed by supabase-js; nothing here stores tokens itself.

const appUrl = () => (typeof window !== 'undefined' ? window.location.origin : '')

// GoTrue answers with its own error codes; map the ones the UI explains to the user
function authError(e: any): AppError {
  const code = e?.code ?? ''
  if (code === 'invalid_credentials') return new AppError('UNAUTHENTICATED', 'invalid_credentials')
  if (code === 'email_not_confirmed') return new AppError('UNAUTHENTICATED', 'email_not_confirmed')
  if (code === 'user_already_exists' || code === 'email_exists') return new AppError('CONFLICT', 'email_exists')
  if (code === 'weak_password') return new AppError('VALIDATION_ERROR', 'weak_password')
  if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit') return new AppError('RATE_LIMITED')
  if (code === 'same_password') return new AppError('VALIDATION_ERROR', 'same_password')
  return toAppError(e)
}

export const authService = {
  async getSession(): Promise<Session | null> {
    const { data, error } = await supabase.auth.getSession()
    if (error) throw authError(error)
    return data.session
  },

  async signIn(email: string, password: string): Promise<User> {
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password })
    if (error) throw authError(error)
    return data.user
  },

  // The profile row is created by a backend trigger from these metadata keys.
  // Returns needsConfirmation when the project requires e-mail confirmation first.
  async signUp(input: { email: string; password: string; fullName: string; locale: Locale; redirectTo?: string }) {
    const { data, error } = await supabase.auth.signUp({
      email: input.email.trim().toLowerCase(),
      password: input.password,
      options: {
        data: { full_name: input.fullName.trim(), preferred_locale: input.locale },
        emailRedirectTo: input.redirectTo ?? `${appUrl()}/login`,
      },
    })
    if (error) throw authError(error)
    return { user: data.user, needsConfirmation: !data.session }
  },

  async signOut() {
    // 'local' always clears this device even if the server call fails (expired session)
    await supabase.auth.signOut({ scope: 'local' })
  },

  async requestPasswordReset(email: string) {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${appUrl()}/reset-password`,
    })
    if (error) throw authError(error)
  },

  async updatePassword(password: string) {
    const { error } = await supabase.auth.updateUser({ password })
    if (error) throw authError(error)
  },

  onAuthStateChange(cb: (event: AuthChangeEvent, session: Session | null) => void) {
    return supabase.auth.onAuthStateChange(cb).data.subscription
  },
}
