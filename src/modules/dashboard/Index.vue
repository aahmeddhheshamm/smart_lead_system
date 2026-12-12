<script setup lang="ts">
import { computed, ref } from "vue";
import { Icon } from "@iconify/vue";
import { useQuery, useQueryClient } from "@tanstack/vue-query";
import MainButton from "@/components/buttons/MainButton.vue";
import StateBlock from "@/components/feedback/StateBlock.vue";
import SkeletonRows from "@/components/feedback/SkeletonRows.vue";
import StageBadge from "@/modules/leads/components/StageBadge.vue";
import TaskItem from "@/modules/tasks/components/TaskItem.vue";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useAuthorization } from "@/composables/useAuthorization";
import { useMembers, useOrgId, useSources } from "@/composables/useLookups";
import { P } from "@/config/permissions";
import { dashboardService } from "@/services/api";
import { stageColor } from "@/constants/options";
import { formatDate, formatNumber, fromNow } from "@/utils";

const { t, seededLabel } = useLocaleSettings();
const { can, canWrite } = useAuthorization();
const orgId = useOrgId();
const queryClient = useQueryClient();
const { sourceName, byId: sourceById } = useSources();
const { memberName } = useMembers();

const PERIODS = [7, 30, 90] as const;
const days = ref<(typeof PERIODS)[number]>(30);
// Recomputed on each refresh so "now" moves forward
const anchor = ref(Date.now());
const range = computed(() => ({ from: new Date(anchor.value - days.value * 86_400_000), to: new Date(anchor.value) }));

const summary = useQuery({
  queryKey: computed(() => ["dashboard", orgId.value, "summary", days.value, anchor.value]),
  queryFn: () => dashboardService.summary(orgId.value, range.value.from, range.value.to),
  enabled: computed(() => !!orgId.value),
});
const recent = useQuery({
  queryKey: computed(() => ["dashboard", orgId.value, "recent"]),
  queryFn: () => dashboardService.recentLeads(orgId.value),
  enabled: computed(() => !!orgId.value),
});
const followUps = useQuery({
  queryKey: computed(() => ["dashboard", orgId.value, "follow-ups"]),
  queryFn: () => dashboardService.upcomingFollowUps(orgId.value),
  enabled: computed(() => !!orgId.value),
});

const refresh = () => {
  anchor.value = Date.now();
  queryClient.invalidateQueries({ queryKey: ["dashboard", orgId.value] });
};

const s = computed(() => summary.data.value);
const kpis = computed(() => {
  if (!s.value) return [];
  return [
    { key: "activeLeads", value: formatNumber(s.value.total_active_leads), icon: "lucide:users" },
    { key: "newLeads", value: formatNumber(s.value.new_leads), icon: "lucide:user-plus" },
    { key: "wonLeads", value: formatNumber(s.value.won_leads), icon: "lucide:trophy" },
    { key: "lostLeads", value: formatNumber(s.value.lost_leads), icon: "lucide:circle-x" },
    { key: "overdue", value: formatNumber(s.value.overdue_follow_ups), icon: "lucide:alarm-clock", danger: s.value.overdue_follow_ups > 0, to: { name: "tasks" } },
    {
      key: "conversion",
      value: s.value.conversion_rate == null ? "—" : `${formatNumber(Math.round(s.value.conversion_rate * 1000) / 10)}%`,
      icon: "lucide:percent",
    },
  ];
});

const byStage = computed(() => [...(s.value?.leads_by_stage ?? [])].sort((a, b) => a.sort_order - b.sort_order));
const byStageMax = computed(() => Math.max(1, ...byStage.value.map((x) => x.count)));
const bySource = computed(() => [...(s.value?.leads_by_source ?? [])].sort((a, b) => b.count - a.count));
const bySourceMax = computed(() => Math.max(1, ...bySource.value.map((x) => x.count)));
const byAgent = computed(() => [...(s.value?.leads_by_agent ?? [])].sort((a, b) => b.active_leads - a.active_leads));

const isEmptyWorkspace = computed(() => s.value && s.value.total_active_leads === 0 && s.value.new_leads === 0 && !recent.data.value?.length);
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="inline-flex rounded-lg border border-line overflow-hidden bg-white" role="group" :aria-label="t('dashboard.period')">
        <button
            v-for="d in PERIODS"
            :key="d"
            type="button"
            class="h-9 px-3 text-sm font-medium"
            :class="days === d ? 'bg-primary-700 text-[#fff]' : 'text-neural-400 hover:bg-gray-200'"
            :aria-pressed="days === d"
            @click="days = d"
        >
          {{ t("dashboard.lastDays", { n: d }) }}
        </button>
      </div>
      <div class="flex items-center gap-3">
        <span v-if="s" class="text-xs text-neural-400">{{ formatDate(s.period.from, "date") }} – {{ formatDate(s.period.to, "date") }}</span>
        <button type="button" class="h-9 px-3 rounded-lg border border-line bg-white text-sm flex items-center gap-2 hover:bg-gray-200" @click="refresh">
          <Icon class="w-4 h-4 shrink-0" icon="lucide:refresh-cw" aria-hidden="true" :class="{ 'animate-spin': summary.isFetching.value }" />
          {{ t("buttons.refresh") }}
        </button>
      </div>
    </div>

    <SkeletonRows v-if="summary.isPending.value" :rows="4" class="card p-5" />
    <StateBlock v-else-if="summary.isError.value" kind="error" class="card" :error="summary.error.value" @retry="summary.refetch()" />
    <template v-else-if="s">
      <section v-if="isEmptyWorkspace" class="card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-lg font-semibold text-heading">{{ t("dashboard.welcome.title") }}</h2>
          <p class="text-sm text-neural-400 mt-1">{{ t("dashboard.welcome.body") }}</p>
        </div>
        <div class="flex gap-2">
          <router-link v-if="canWrite" :to="{ name: 'leads', query: { new: '1' } }"><MainButton text="leads.newLead" is-add-btn /></router-link>
          <router-link v-if="can(P.inviteAgent)" :to="{ name: 'team' }" class="h-10 px-4 rounded border border-line bg-white text-sm font-medium flex items-center">{{ t("team.invite") }}</router-link>
        </div>
      </section>

      <p v-if="s.scope === 'own'" class="text-xs text-neural-400">{{ t("dashboard.ownScope") }}</p>

      <section class="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3" :aria-label="t('dashboard.kpis')">
        <component
            :is="k.to ? 'router-link' : 'div'"
            v-for="k in kpis"
            :key="k.key"
            :to="k.to"
            class="card p-4 flex flex-col gap-2"
            :class="{ 'hover:border-primary-300': k.to }"
        >
          <span class="flex items-center gap-2 text-xs text-neural-400">
            <Icon :icon="k.icon" class="w-4 h-4 shrink-0" aria-hidden="true" />{{ t(`dashboard.kpi.${k.key}`) }}
          </span>
          <span class="text-2xl font-semibold tabular-nums" :class="k.danger ? 'text-danger' : 'text-heading'">{{ k.value }}</span>
        </component>
      </section>

      <div class="grid lg:grid-cols-2 gap-4">
        <section class="card p-5">
          <h2 class="font-semibold text-heading mb-4">{{ t("dashboard.byStage") }}</h2>
          <ul class="flex flex-col gap-3">
            <li v-for="row in byStage" :key="row.stage_id" class="grid grid-cols-[8rem_1fr_3rem] items-center gap-3 text-sm">
              <span class="truncate">{{ seededLabel("stages", row.key, row.name) }}</span>
              <span class="h-2 rounded-full bg-gray-200 overflow-hidden" aria-hidden="true">
                <span class="block h-full rounded-full" :style="{ width: `${(row.count / byStageMax) * 100}%`, background: stageColor(row) }" />
              </span>
              <span class="text-end tabular-nums">{{ formatNumber(row.count) }}</span>
            </li>
          </ul>
        </section>

        <section class="card p-5">
          <h2 class="font-semibold text-heading mb-4">{{ t("dashboard.bySource") }}</h2>
          <p v-if="!bySource.length" class="text-sm text-neural-400">{{ t("dashboard.noData") }}</p>
          <ul v-else class="flex flex-col gap-3">
            <li v-for="row in bySource" :key="row.source_id ?? 'none'" class="grid grid-cols-[8rem_1fr_3rem] items-center gap-3 text-sm">
              <span class="truncate">{{ row.source_id ? (sourceById.get(row.source_id) ? sourceName(sourceById.get(row.source_id)) : row.name) : t("dashboard.noSource") }}</span>
              <span class="h-2 rounded-full bg-gray-200 overflow-hidden" aria-hidden="true">
                <span class="block h-full rounded-full bg-primary-700" :style="{ width: `${(row.count / bySourceMax) * 100}%` }" />
              </span>
              <span class="text-end tabular-nums">{{ formatNumber(row.count) }}</span>
            </li>
          </ul>
        </section>
      </div>

      <section v-if="can(P.dashboardByAgent) && byAgent.length" class="card p-5 overflow-x-auto">
        <h2 class="font-semibold text-heading mb-4">{{ t("dashboard.byAgent") }}</h2>
        <table class="w-full text-sm">
          <thead class="text-neural-400 text-xs">
            <tr>
              <th scope="col" class="text-start font-medium pb-2">{{ t("fields.name") }}</th>
              <th scope="col" class="text-start font-medium pb-2">{{ t("fields.role") }}</th>
              <th scope="col" class="text-end font-medium pb-2">{{ t("dashboard.kpi.activeLeads") }}</th>
              <th scope="col" class="text-end font-medium pb-2">{{ t("dashboard.kpi.newLeads") }}</th>
              <th scope="col" class="text-end font-medium pb-2">{{ t("dashboard.kpi.wonLeads") }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line">
            <tr v-for="a in byAgent" :key="a.user_id">
              <td class="py-2">{{ a.full_name || memberName(a.user_id) }}</td>
              <td class="py-2 text-neural-400">{{ t(`roles.${a.role}`) }}</td>
              <td class="py-2 text-end tabular-nums">{{ formatNumber(a.active_leads) }}</td>
              <td class="py-2 text-end tabular-nums">{{ formatNumber(a.new_leads) }}</td>
              <td class="py-2 text-end tabular-nums">{{ formatNumber(a.won_leads) }}</td>
            </tr>
          </tbody>
        </table>
      </section>
    </template>

    <div class="grid lg:grid-cols-2 gap-4">
      <section class="card p-5">
        <div class="flex items-center justify-between mb-3">
          <h2 class="font-semibold text-heading">{{ t("dashboard.recentLeads") }}</h2>
          <router-link :to="{ name: 'leads' }" class="text-sm text-primary-700 hover:underline">{{ t("buttons.viewAll") }}</router-link>
        </div>
        <SkeletonRows v-if="recent.isPending.value" :rows="4" />
        <StateBlock v-else-if="recent.isError.value" kind="error" compact :error="recent.error.value" @retry="recent.refetch()" />
        <p v-else-if="!recent.data.value?.length" class="text-sm text-neural-400 py-4">{{ t("dashboard.noLeads") }}</p>
        <ul v-else class="divide-y divide-line">
          <li v-for="lead in recent.data.value" :key="lead.id">
            <router-link :to="{ name: 'leadDetails', params: { id: lead.id } }" class="flex items-center justify-between gap-3 py-2.5 hover:bg-gray-200/40 rounded px-1">
              <span class="min-w-0">
                <span class="block font-medium truncate">{{ lead.full_name }}</span>
                <span class="block text-xs text-neural-400">{{ memberName(lead.assigned_to) }} · {{ fromNow(lead.created_at) }}</span>
              </span>
              <StageBadge :stage-id="lead.stage_id" />
            </router-link>
          </li>
        </ul>
      </section>

      <section class="card p-5">
        <div class="flex items-center justify-between mb-3">
          <h2 class="font-semibold text-heading">{{ t("dashboard.upcomingFollowUps") }}</h2>
          <router-link :to="{ name: 'tasks' }" class="text-sm text-primary-700 hover:underline">{{ t("buttons.viewAll") }}</router-link>
        </div>
        <SkeletonRows v-if="followUps.isPending.value" :rows="4" />
        <StateBlock v-else-if="followUps.isError.value" kind="error" compact :error="followUps.error.value" @retry="followUps.refetch()" />
        <p v-else-if="!followUps.data.value?.length" class="text-sm text-neural-400 py-4">{{ t("dashboard.noFollowUps") }}</p>
        <div v-else class="divide-y divide-line">
          <TaskItem v-for="task in followUps.data.value" :key="task.id" :task="task" :show-assignee="can(P.tasksViewAll)" :can-manage="false" />
        </div>
      </section>
    </div>
  </div>
</template>
