import { computed } from 'vue'
import { useAuthStore } from '@/store/auth'
import type { Permission } from '@/config/permissions'

// UI-side capability checks (see src/config/permissions.ts). Hiding a button is a convenience
// only: the database authorizes every request again (RLS, triggers, RPC role checks).
export function useAuthorization() {
  const auth = useAuthStore()

  const can = (...anyOf: Permission[]) => auth.can(...anyOf)

  // write actions also need a subscription that is not expired (organization read-only otherwise)
  const canWrite = computed(() => auth.canWrite)
  const canDo = (...anyOf: Permission[]) => auth.canWrite && can(...anyOf)

  return {
    can,
    canDo,
    canWrite,
    role: computed(() => auth.role),
    userId: computed(() => auth.userId),
  }
}
