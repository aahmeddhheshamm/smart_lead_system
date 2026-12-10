<script setup lang="ts">
import { computed } from "vue";
import { useQuery } from "@tanstack/vue-query";
import StatusBadge from "@/components/UI/StatusBadge.vue";
import StateBlock from "@/components/feedback/StateBlock.vue";
import SkeletonRows from "@/components/feedback/SkeletonRows.vue";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useAuthorization } from "@/composables/useAuthorization";
import { useOrgId } from "@/composables/useLookups";
import { useAuthStore } from "@/store/auth";
import { P } from "@/config/permissions";
import { subscriptionService } from "@/services/api";
import { formatDate, formatMoney, formatNumber } from "@/utils";

// Read-only in V1: plans are activated by the platform admin (admin-activate-subscription), not by payment here.
const { t, seededLabel } = useLocaleSettings();
const { can } = useAuthorization();
const auth = useAuthStore();
const orgId = useOrgId();

const sub = useQuery({
  queryKey: computed(() => ["subscription", orgId.value]),
  queryFn: async () => {
    const s = await subscriptionService.get(orgId.value);
    auth.subscription = s;
    return s;
  },
  enabled: computed(() => !!orgId.value),
});
const usage = useQuery({
  queryKey: computed(() => ["subscription", orgId.value, "usage"]),
  queryFn: () => subscriptionService.usage(orgId.value, can(P.invitationsView)),
  enabled: computed(() => !!orgId.value),
});

const meters = computed(() => {
  const s = sub.data.value;
  const u = usage.data.value;
  if (!s || !u) return [];
  return [
    { key: "users", used: u.users, max: s.max_users },
    { key: "leads", used: u.leads, max: s.max_leads },
  ];
});
const statusTone = (s: string) => (["trial", "active"].includes(s) ? "success" : s === "past_due" ? "warn" : "danger") as "success" | "warn" | "danger";
</script>

<template>
  <div class="flex flex-col gap-5 max-w-3xl">
    <div>
      <h2 class="font-semibold text-heading">{{ t("settings.subscription.title") }}</h2>
      <p class="text-sm text-neural-400">{{ t("settings.subscription.help") }}</p>
    </div>

    <SkeletonRows v-if="sub.isPending.value" :rows="3" />
    <StateBlock v-else-if="sub.isError.value" kind="error" :error="sub.error.value" @retry="sub.refetch()" />
    <StateBlock v-else-if="!sub.data.value" kind="empty" :title="t('settings.subscription.none')" :message="t('settings.subscription.contact')" />
    <template v-else>
      <dl class="grid sm:grid-cols-3 gap-4 rounded-lg border border-line p-4">
        <div>
          <dt class="text-xs text-neural-400">{{ t("settings.subscription.plan") }}</dt>
          <dd class="font-semibold mt-1">{{ seededLabel("plans", sub.data.value.plan_key, sub.data.value.plan?.name ?? sub.data.value.plan_key) }}</dd>
          <dd v-if="sub.data.value.plan?.price_egp" class="text-xs text-neural-400">{{ t("settings.subscription.perMonth", { price: formatMoney(sub.data.value.plan.price_egp) }) }}</dd>
        </div>
        <div>
          <dt class="text-xs text-neural-400">{{ t("fields.status") }}</dt>
          <dd class="mt-1"><StatusBadge :value="sub.data.value.status" :label="t(`subscriptionStatuses.${sub.data.value.status}`)" :tone="statusTone(sub.data.value.status)" /></dd>
        </div>
        <div>
          <dt class="text-xs text-neural-400">{{ sub.data.value.status === "trial" ? t("settings.subscription.trialEnds") : t("settings.subscription.periodEnds") }}</dt>
          <dd class="font-medium mt-1">{{ sub.data.value.current_period_end ? formatDate(sub.data.value.current_period_end, "date") : "—" }}</dd>
        </div>
      </dl>

      <div v-if="!auth.canWrite" class="rounded-lg border border-danger/30 bg-danger/5 p-4 text-sm" role="status">
        {{ t("banners.readOnly") }}
      </div>

      <section>
        <h3 class="font-medium mb-3">{{ t("settings.subscription.usage") }}</h3>
        <SkeletonRows v-if="usage.isPending.value" :rows="2" />
        <StateBlock v-else-if="usage.isError.value" kind="error" compact :error="usage.error.value" @retry="usage.refetch()" />
        <ul v-else class="flex flex-col gap-4">
          <li v-for="m in meters" :key="m.key">
            <div class="flex justify-between text-sm mb-1">
              <span>{{ t(`settings.subscription.meters.${m.key}`) }}</span>
              <span class="tabular-nums">{{ formatNumber(m.used) }} / {{ formatNumber(m.max) }}</span>
            </div>
            <div
                class="h-2 rounded-full bg-gray-200 overflow-hidden"
                role="progressbar"
                :aria-valuenow="m.used"
                aria-valuemin="0"
                :aria-valuemax="m.max"
                :aria-label="t(`settings.subscription.meters.${m.key}`)"
            >
              <div class="h-full rounded-full" :class="m.used >= m.max ? 'bg-danger' : m.used / m.max > 0.8 ? 'bg-warning' : 'bg-primary-700'" :style="{ width: `${Math.min(100, (m.used / Math.max(1, m.max)) * 100)}%` }" />
            </div>
          </li>
        </ul>
        <p class="text-xs text-neural-400 mt-3">{{ t("settings.subscription.usageHelp") }}</p>
      </section>

      <p class="text-sm text-neural-400">{{ t("settings.subscription.contact") }}</p>
    </template>
  </div>
</template>
