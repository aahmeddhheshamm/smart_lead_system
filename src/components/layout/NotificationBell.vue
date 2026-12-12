<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from "vue";
import { Popover, PopoverButton, PopoverPanel } from "@headlessui/vue";
import { useQuery, useQueryClient } from "@tanstack/vue-query";
import { Icon } from "@iconify/vue";
import { useRouter } from "vue-router";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useErrorMessage } from "@/composables/useErrorMessage";
import { useOrgId } from "@/composables/useLookups";
import { useAuthStore } from "@/store/auth";
import { notificationService } from "@/services/api";
import type { AppNotification } from "@/types/domain";
import { fromNow } from "@/utils";

// In-app notifications written by the n8n workflows. New ones arrive live through Supabase Realtime;
// the list also refreshes every minute in case the socket was asleep.
const { t, te } = useLocaleSettings();
const { notify } = useErrorMessage();
const auth = useAuthStore();
const orgId = useOrgId();
const router = useRouter();
const queryClient = useQueryClient();

const key = computed(() => ["notifications", orgId.value]);
const { data } = useQuery({
  queryKey: key,
  queryFn: () => notificationService.list(orgId.value),
  enabled: computed(() => !!orgId.value),
  refetchInterval: 60_000,
});
const items = computed<AppNotification[]>(() => data.value ?? []);
const unread = computed(() => items.value.filter((n) => !n.read_at).length);

const ICONS: Record<string, string> = {
  lead_assigned: "lucide:user-round-plus",
  lead_unassigned: "lucide:user-round-x",
  sla_breach: "lucide:timer",
  task_due: "lucide:alarm-clock",
  task_overdue: "lucide:triangle-alert",
  stale_lead: "lucide:hourglass",
  deal_won: "lucide:trophy",
  hot_lead: "lucide:flame",
  daily_report: "lucide:chart-column",
};

// Rendered in the reader's language from the type and its data; the stored title is the fallback
const text = (n: AppNotification) => {
  const k = `notifications.types.${n.type}`;
  return te(k) ? t(k, { name: n.data.lead_name ?? "", task: n.data.task_title ?? "", score: n.data.score ?? "", date: n.data.report_date ?? "" }) : n.title;
};

let channel: RealtimeChannel | null = null;
const listen = (userId: string | null) => {
  if (channel) notificationService.unsubscribe(channel);
  channel = null;
  if (!userId) return;
  channel = notificationService.subscribe(userId, (n) => {
    if (n.organization_id !== orgId.value) return;
    queryClient.setQueryData<AppNotification[]>(key.value, (old) => [n, ...(old ?? []).filter((x) => x.id !== n.id)]);
    // the lead, its tasks and the dashboard may have changed with it
    ["leads", "tasks", "dashboard", "activities", "lead-insight"].forEach((k) => queryClient.invalidateQueries({ queryKey: [k] }));
  });
};
watch(() => auth.userId, listen, { immediate: true });
onBeforeUnmount(() => listen(null));

const open = async (n: AppNotification, close: () => void) => {
  close();
  if (!n.read_at) {
    queryClient.setQueryData<AppNotification[]>(key.value, (old) => (old ?? []).map((x) => (x.id === n.id ? { ...x, read_at: new Date().toISOString() } : x)));
    notificationService.markRead([n.id]).catch(notify);
  }
  if (n.data.lead_id) router.push({ name: "leadDetails", params: { id: n.data.lead_id } });
  else if (n.type === "daily_report") router.push({ name: "dashboard" });
};

const markAll = async () => {
  try {
    await notificationService.markAllRead(orgId.value);
    queryClient.setQueryData<AppNotification[]>(key.value, (old) => (old ?? []).map((x) => ({ ...x, read_at: x.read_at ?? new Date().toISOString() })));
  } catch (e) {
    notify(e);
  }
};
</script>

<template>
  <Popover class="relative">
    <PopoverButton
        class="relative h-10 w-10 inline-flex items-center justify-center rounded-lg text-neural-400 hover:bg-gray-200 hover:text-heading"
        :aria-label="unread ? t('notifications.unreadLabel', { count: unread }) : t('notifications.title')"
    >
      <Icon icon="lucide:bell" class="w-5 h-5" aria-hidden="true" />
      <span v-if="unread" class="absolute top-1.5 end-1.5 min-w-[1.1rem] h-[1.1rem] px-1 rounded-full bg-danger text-white text-[10px] font-semibold leading-[1.1rem] text-center" aria-hidden="true">
        {{ unread > 9 ? "9+" : unread }}
      </span>
    </PopoverButton>
    <PopoverPanel v-slot="{ close }" class="absolute z-30 mt-2 end-0 w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-line bg-white shadow-lg focus:outline-none">
      <div class="flex items-center justify-between px-4 py-3 border-b border-line">
        <h2 class="text-sm font-semibold text-heading">{{ t("notifications.title") }}</h2>
        <button v-if="unread" type="button" class="text-xs font-medium text-primary-700 hover:underline" @click="markAll">{{ t("notifications.markAllRead") }}</button>
      </div>
      <ul v-if="items.length" class="max-h-[60vh] overflow-y-auto divide-y divide-line">
        <li v-for="n in items" :key="n.id">
          <button type="button" class="w-full text-start flex items-start gap-3 px-4 py-3 hover:bg-gray-100" :class="{ 'bg-primary-50/50': !n.read_at }" @click="open(n, close)">
            <span class="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" :class="n.type === 'deal_won' ? 'bg-success/10 text-[#15803D]' : ['sla_breach', 'task_overdue', 'lead_unassigned'].includes(n.type) ? 'bg-danger/10 text-danger' : 'bg-primary-50 text-primary-700'">
              <Icon :icon="ICONS[n.type] ?? 'lucide:bell'" class="w-4 h-4" aria-hidden="true" />
            </span>
            <span class="flex-1 min-w-0">
              <span class="block text-sm text-heading" :class="{ 'font-medium': !n.read_at }">{{ text(n) }}</span>
              <span class="block text-xs text-neural-300 mt-0.5">{{ fromNow(n.created_at) }}</span>
            </span>
            <span v-if="!n.read_at" class="w-2 h-2 mt-2 rounded-full bg-primary-700 shrink-0" :aria-label="t('notifications.unread')" />
          </button>
        </li>
      </ul>
      <p v-else class="px-4 py-8 text-center text-sm text-neural-300">{{ t("notifications.empty") }}</p>
    </PopoverPanel>
  </Popover>
</template>
