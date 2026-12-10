// Error model from the backend contract (docs/api-contract.md §1).
// RPCs and triggers raise a stable code in `message`; raw Postgres/PostgREST codes are mapped here.

export const ERROR_CODES = [
  'UNAUTHENTICATED',
  'FORBIDDEN',
  'NOT_FOUND',
  'VALIDATION_ERROR',
  'DUPLICATE_LEAD_WARNING',
  'CONFLICT',
  'SUBSCRIPTION_LIMIT_REACHED',
  'SUBSCRIPTION_INACTIVE',
  'INVITATION_INVALID',
  'INVITATION_EXPIRED',
  'RATE_LIMITED',
  'INTERNAL_ERROR',
  // client-side only
  'NETWORK_ERROR',
] as const

export type ErrorCode = (typeof ERROR_CODES)[number]

const KNOWN = new Set<string>(ERROR_CODES)

export class AppError extends Error {
  readonly code: ErrorCode
  readonly hint?: string
  readonly details?: string

  constructor(code: ErrorCode, hint?: string, details?: string) {
    super(code)
    this.name = 'AppError'
    this.code = code
    this.hint = hint || undefined
    this.details = details || undefined
  }

  // `details` is a JSON string for DUPLICATE_LEAD_WARNING and deactivate_member's VALIDATION_ERROR
  detailsJson<T = unknown>(): T | null {
    if (!this.details) return null
    try {
      return JSON.parse(this.details) as T
    } catch {
      return null
    }
  }
}

type RawError = { code?: string; message?: string; hint?: string | null; details?: string | null; status?: number; name?: string }

export function toAppError(e: unknown): AppError {
  if (e instanceof AppError) return e
  const err = (e ?? {}) as RawError

  if (err.message && KNOWN.has(err.message)) return new AppError(err.message as ErrorCode, err.hint ?? undefined, err.details ?? undefined)

  // supabase-js network failures
  if (err.name === 'TypeError' || err.message === 'Failed to fetch' || err.name === 'FunctionsFetchError') return new AppError('NETWORK_ERROR')

  // Postgres codes that can reach a client doing direct table writes
  if (err.code === '42501') return new AppError('FORBIDDEN')
  if (['23514', '23503', '23502', '22P02', '22001', '23505'].includes(err.code ?? '')) return new AppError('VALIDATION_ERROR', err.hint ?? undefined)
  if (err.code === 'PGRST116') return new AppError('NOT_FOUND')
  if (err.code === 'PGRST301' || err.status === 401) return new AppError('UNAUTHENTICATED')

  return new AppError('INTERNAL_ERROR')
}

// Throws the mapped error when a supabase-js call failed, else returns its data
// On success PostgREST returns rows ([] for none) and .single() returns exactly one row, so `data`
// is only null for void RPCs; callers of those ignore the value.
export function unwrap<T>(res: { data: T | null; error: unknown }): T {
  if (res.error) throw toAppError(res.error)
  return res.data as T
}

// Edge Functions answer { data } or { error: { code, message, details } }
export async function unwrapFunction<T>(res: { data: any; error: any }): Promise<T> {
  if (!res.error) return (res.data?.data ?? res.data) as T
  const context: Response | undefined = res.error?.context
  if (context && typeof context.json === 'function') {
    try {
      const body = await context.json()
      const e = body?.error
      if (e?.code && KNOWN.has(e.code)) {
        return Promise.reject(new AppError(e.code, e.message, e.details ? JSON.stringify(e.details) : undefined))
      }
    } catch {
      /* body was not JSON */
    }
  }
  return Promise.reject(toAppError(res.error))
}
