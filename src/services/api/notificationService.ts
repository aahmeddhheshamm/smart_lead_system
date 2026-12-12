import type { RealtimeChannel } from '@supabase/supabase-js'
import { supabase } from '@/services/supabase/client'
import { toAppError, unwrap } from './errors'
import type { AppNotification } from '@/types/domain'

// Notifications are created by n8n (automation_notify) and are private to their recipient (RLS).
export const notificationService = {
  async list(orgId: string, limit = 30): Promise<AppNotification[]> {
    return unwrap(
      await supabase
        .from('notifications')
        .select('*')
        .eq('organization_id', orgId)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(limit),
    ) as AppNotification[]
  },

  async unreadCount(orgId: string): Promise<number> {
    const { count, error } = await supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('organization_id', orgId)
      .is('read_at', null)
    if (error) throw toAppError(error)
    return count ?? 0
  },

  async markRead(ids: string[]) {
    if (!ids.length) return
    unwrap(await supabase.from('notifications').update({ read_at: new Date().toISOString() }).in('id', ids).is('read_at', null))
  },

  async markAllRead(orgId: string) {
    unwrap(
      await supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('organization_id', orgId).is('read_at', null),
    )
  },

  // Live inserts for the signed-in user (Realtime applies the same RLS policy)
  subscribe(userId: string, onInsert: (n: AppNotification) => void): RealtimeChannel {
    return supabase
      .channel(`notifications:${userId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` }, (payload) =>
        onInsert(payload.new as AppNotification),
      )
      .subscribe()
  },

  unsubscribe(channel: RealtimeChannel) {
    void supabase.removeChannel(channel)
  },
}
