import { toast } from 'vue3-toastify'
import { useLocaleSettings } from '@/composables/useLocaleSettings'
import { toAppError } from '@/services/api/errors'

// Turns any thrown error into a translated, user-facing sentence. Raw server messages are never
// shown (they may contain internals); stable codes and known hints map to locale keys.
export function useErrorMessage() {
  const { t, te } = useLocaleSettings()

  const message = (e: unknown): string => {
    const err = toAppError(e)
    if (err.hint && te(`errors.hints.${err.hint}`)) return t(`errors.hints.${err.hint}`)
    return t(`errors.${err.code}`)
  }

  const notify = (e: unknown) => toast.error(message(e))

  return { message, notify }
}
