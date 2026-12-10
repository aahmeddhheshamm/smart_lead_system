import { computed } from 'vue'
import { useAuthStore } from '@/store/auth'
import type { Permission } from '@/config/permissions'

export interface NavItem {
  key: string
  routeName: string
  icon: string
  permission?: Permission[]
  // shown in the mobile bottom bar (max 5)
  mobile?: boolean
}

const ITEMS: NavItem[] = [
  { key: 'dashboard', routeName: 'dashboard', icon: 'lucide:layout-dashboard', mobile: true },
  { key: 'leads', routeName: 'leads', icon: 'lucide:users', mobile: true },
  { key: 'pipeline', routeName: 'pipeline', icon: 'lucide:square-kanban', mobile: true },
  { key: 'tasks', routeName: 'tasks', icon: 'lucide:calendar-check', mobile: true },
  { key: 'team', routeName: 'team', icon: 'lucide:user-round-cog' },
  { key: 'settings', routeName: 'settings', icon: 'lucide:settings', mobile: true },
]

// Entries the current member can open; the router enforces the same permissions
export function useNavigation() {
  const auth = useAuthStore()
  const items = computed(() => ITEMS.filter((i) => !i.permission || auth.can(...i.permission)))
  const mobileItems = computed(() => items.value.filter((i) => i.mobile))
  return { items, mobileItems }
}
