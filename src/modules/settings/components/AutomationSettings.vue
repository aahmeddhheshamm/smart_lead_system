<script setup lang="ts">
import { computed, reactive, ref, watch } from "vue";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/vue-query";
import { Icon } from "@iconify/vue";
import { toast } from "vue3-toastify";
import MainButton from "@/components/buttons/MainButton.vue";
import ConfirmDialog from "@/components/UI/modals/ConfirmDialog.vue";
import StatusBadge from "@/components/UI/StatusBadge.vue";
import Pagination from "@/components/data/Pagination.vue";
import StateBlock from "@/components/feedback/StateBlock.vue";
import SkeletonRows from "@/components/feedback/SkeletonRows.vue";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useAuthorization } from "@/composables/useAuthorization";
import { useErrorMessage } from "@/composables/useErrorMessage";
import { useOrgId, useSources } from "@/composables/useLookups";
import { P } from "@/config/permissions";
import { automationService, INTAKE_URL } from "@/services/api";
import { ASSIGNMENT_STRATEGIES, type AutomationSettings, type AutomationSettingsPatch } from "@/types/domain";
import { formatDate } from "@/utils";

// Owners change these settings; managers can see them and the run log (RLS). n8n reads them on every run.
const { t, label } = useLocaleSettings();
const { canDo } = useAuthorization();
const { notify } = useErrorMessage();
const queryClient = useQueryClient();
const orgId = useOrgId();
const { sourceOptions } = useSources();
const editable = computed(() => canDo(P.automationsManage));

const settingsQuery = useQuery({
  queryKey: computed(() => ["automation-settings", orgId.value]),
  queryFn: () => automationService.settings(orgId.value),
  enabled: computed(() => !!orgId.value),
});

type Form = Required<AutomationSettingsPatch>;
const KEYS: Array<keyof Form> = [
  "auto_assign_enabled", "assignment_strategy", "first_contact_task_enabled", "first_contact_minutes",
  "sla_alert_enabled", "sla_minutes", "stale_lead_enabled", "stale_days", "task_reminders_enabled",
  "scoring_enabled", "daily_report_enabled", "daily_report_hour", "email_notifications_enabled",
  "intake_enabled", "intake_source_id",
];
const form = reactive({} as Form);
const load = (s: AutomationSettings | null | undefined) => {
  if (s) for (const k of KEYS) (form as Record<string, unknown>)[k] = s[k];
};
watch(() => settingsQuery.data.value, load, { immediate: true });

const dirty = computed(() => {
  const s = settingsQuery.data.value;
  return !!s && KEYS.some((k) => form[k] !== s[k]);
});

const saving = ref(false);
const save = async () => {
  const s = settingsQuery.data.value;
  if (!s || saving.value) return;
  const patch: AutomationSettingsPatch = {};
  for (const k of KEYS) if (form[k] !== s[k]) (patch as Record<string, unknown>)[k] = form[k];
  saving.value = true;
  try {
    const updated = await automationService.update(orgId.value, patch);
    queryClient.setQueryData(["automation-settings", orgId.value], updated);
    toast.success(t("messages.saved"));
  } catch (e) {
    notify(e);
  } finally {
    saving.value = false;
  }
};

/* ---------- website intake key ---------- */
const showRotate = ref(false);
const newKey = ref("");
const rotate = async () => {
  const res = await automationService.rotateIntakeKey(orgId.value);
  newKey.value = res.intake_key;
  await settingsQuery.refetch();
};
const copy = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(t("buttons.copied"));
  } catch {
    /* clipboard blocked: the value stays selectable on screen */
  }
};
const example = computed(
  () =>
    `curl -X POST ${INTAKE_URL || "<n8n>/webhook/smart-lead/intake"} \\\n  -H "Content-Type: application/json" \\\n  -H "X-Intake-Key: ${newKey.value || "sli_…"}" \\\n  -d '{"full_name":"Mona Adel","phone":"01001234567","message":"3-bedroom apartment in New Cairo","budget":"4000000"}'`,
);

/* ---------- run log ---------- */
const page = ref(1);
const pageSize = ref(10);
watch(pageSize, () => (page.value = 1));
const runsQuery = useQuery({
  queryKey: computed(() => ["automation-runs", orgId.value, page.value, pageSize.value]),
  queryFn: () => automationService.runs(orgId.value, page.value, pageSize.value),
  enabled: computed(() => !!orgId.value),
  placeholderData: keepPreviousData,
  refetchInterval: 30_000,
});
const runDetail = (summary: Record<string, unknown>) =>
  Object.entries(summary)
    .filter(([k, v]) => !["attempt", "event_type"].includes(k) && v !== null && typeof v !== "object" && !String(k).endsWith("_to"))
    .map(([k, v]) => `${label("settings", `automations.summaryKeys.${k}`, k)}: ${typeof v === "boolean" ? (v ? "✓" : "—") : v}`)
    .join(" · ");

const hours = Array.from({ length: 24 }, (_, h) => ({ id: h, name: `${String(h).padStart(2, "0")}:00` }));
</script>

<template>
  <div class="flex flex-col gap-6 max-w-4xl">
    <div>
      <h2 class="font-semibold text-heading">{{ t("settings.automations.title") }}</h2>
      <p class="text-sm text-neural-400">{{ t("settings.automations.help") }}</p>
    </div>

    <SkeletonRows v-if="settingsQuery.isPending.value" :rows="8" />
    <StateBlock v-else-if="settingsQuery.isError.value" kind="error" :error="settingsQuery.error.value" @retry="settingsQuery.refetch()" />
    <StateBlock v-else-if="!settingsQuery.data.value" kind="empty" :title="t('settings.automations.unavailable')" />

    <form v-else class="flex flex-col gap-6" @submit.prevent="save">
      <fieldset :disabled="!editable" class="flex flex-col gap-6">
        <!-- assignment -->
        <section class="rounded-xl border border-line p-4 flex flex-col gap-3">
          <h3 class="text-sm font-semibold text-heading flex items-center gap-2"><Icon icon="lucide:shuffle" class="w-4 h-4" aria-hidden="true" />{{ t("settings.automations.assignment") }}</h3>
          <label class="flex items-start gap-3 text-sm">
            <input v-model="form.auto_assign_enabled" type="checkbox" class="w-4 h-4 mt-0.5 accent-primary-700" />
            <span><span class="font-medium text-heading">{{ t("settings.automations.autoAssign") }}</span><span class="block text-neural-400">{{ t("settings.automations.autoAssignHelp") }}</span></span>
          </label>
          <div class="ps-7 max-w-xs">
            <label class="field-label" for="strategy">{{ t("settings.automations.strategy") }}</label>
            <select id="strategy" v-model="form.assignment_strategy" class="field-control" :disabled="!form.auto_assign_enabled">
              <option v-for="s in ASSIGNMENT_STRATEGIES" :key="s" :value="s">{{ t(`settings.automations.strategies.${s}`) }}</option>
            </select>
          </div>
        </section>

        <!-- follow-ups -->
        <section class="rounded-xl border border-line p-4 flex flex-col gap-3">
          <h3 class="text-sm font-semibold text-heading flex items-center gap-2"><Icon icon="lucide:bell-ring" class="w-4 h-4" aria-hidden="true" />{{ t("settings.automations.followUps") }}</h3>
          <div class="flex flex-wrap items-center gap-3 text-sm">
            <label class="flex items-center gap-3 flex-1 min-w-64">
              <input v-model="form.first_contact_task_enabled" type="checkbox" class="w-4 h-4 accent-primary-700" />
              <span class="font-medium text-heading">{{ t("settings.automations.firstContactTask") }}</span>
            </label>
            <label class="flex items-center gap-2 text-neural-400">{{ t("settings.automations.dueIn") }}
              <input v-model.number="form.first_contact_minutes" type="number" min="5" max="1440" class="field-control !w-24" :disabled="!form.first_contact_task_enabled" />
              {{ t("settings.automations.minutes") }}
            </label>
          </div>
          <div class="flex flex-wrap items-center gap-3 text-sm">
            <label class="flex items-center gap-3 flex-1 min-w-64">
              <input v-model="form.sla_alert_enabled" type="checkbox" class="w-4 h-4 accent-primary-700" />
              <span class="font-medium text-heading">{{ t("settings.automations.slaAlert") }}</span>
            </label>
            <label class="flex items-center gap-2 text-neural-400">{{ t("settings.automations.after") }}
              <input v-model.number="form.sla_minutes" type="number" min="5" max="1440" class="field-control !w-24" :disabled="!form.sla_alert_enabled" />
              {{ t("settings.automations.minutes") }}
            </label>
          </div>
          <div class="flex flex-wrap items-center gap-3 text-sm">
            <label class="flex items-center gap-3 flex-1 min-w-64">
              <input v-model="form.stale_lead_enabled" type="checkbox" class="w-4 h-4 accent-primary-700" />
              <span class="font-medium text-heading">{{ t("settings.automations.staleLead") }}</span>
            </label>
            <label class="flex items-center gap-2 text-neural-400">{{ t("settings.automations.after") }}
              <input v-model.number="form.stale_days" type="number" min="1" max="60" class="field-control !w-24" :disabled="!form.stale_lead_enabled" />
              {{ t("settings.automations.days") }}
            </label>
          </div>
          <label class="flex items-center gap-3 text-sm">
            <input v-model="form.task_reminders_enabled" type="checkbox" class="w-4 h-4 accent-primary-700" />
            <span class="font-medium text-heading">{{ t("settings.automations.taskReminders") }}</span>
          </label>
        </section>

        <!-- insights & reports -->
        <section class="rounded-xl border border-line p-4 flex flex-col gap-3">
          <h3 class="text-sm font-semibold text-heading flex items-center gap-2"><Icon icon="lucide:sparkles" class="w-4 h-4" aria-hidden="true" />{{ t("settings.automations.insights") }}</h3>
          <label class="flex items-start gap-3 text-sm">
            <input v-model="form.scoring_enabled" type="checkbox" class="w-4 h-4 mt-0.5 accent-primary-700" />
            <span><span class="font-medium text-heading">{{ t("settings.automations.scoring") }}</span><span class="block text-neural-400">{{ t("settings.automations.scoringHelp") }}</span></span>
          </label>
          <div class="flex flex-wrap items-center gap-3 text-sm">
            <label class="flex items-center gap-3 flex-1 min-w-64">
              <input v-model="form.daily_report_enabled" type="checkbox" class="w-4 h-4 accent-primary-700" />
              <span class="font-medium text-heading">{{ t("settings.automations.dailyReport") }}</span>
            </label>
            <label class="flex items-center gap-2 text-neural-400">{{ t("settings.automations.at") }}
              <select v-model.number="form.daily_report_hour" class="field-control !w-28" :disabled="!form.daily_report_enabled" dir="ltr">
                <option v-for="h in hours" :key="h.id" :value="h.id">{{ h.name }}</option>
              </select>
            </label>
          </div>
          <label class="flex items-center gap-3 text-sm">
            <input v-model="form.email_notifications_enabled" type="checkbox" class="w-4 h-4 accent-primary-700" />
            <span class="font-medium text-heading">{{ t("settings.automations.email") }}</span>
          </label>
        </section>

        <!-- website intake -->
        <section class="rounded-xl border border-line p-4 flex flex-col gap-3">
          <h3 class="text-sm font-semibold text-heading flex items-center gap-2"><Icon icon="lucide:globe" class="w-4 h-4" aria-hidden="true" />{{ t("settings.automations.intake") }}</h3>
          <p class="text-sm text-neural-400">{{ t("settings.automations.intakeHelp") }}</p>
          <label class="flex items-center gap-3 text-sm">
            <input v-model="form.intake_enabled" type="checkbox" class="w-4 h-4 accent-primary-700" :disabled="!settingsQuery.data.value.intake_key_hint" />
            <span class="font-medium text-heading">{{ t("settings.automations.intakeEnabled") }}</span>
          </label>
          <div class="grid sm:grid-cols-2 gap-3">
            <div>
              <label class="field-label" for="intake-source">{{ t("settings.automations.intakeSource") }}</label>
              <select id="intake-source" v-model="form.intake_source_id" class="field-control">
                <option :value="null">{{ t("settings.automations.intakeSourceAuto") }}</option>
                <option v-for="s in sourceOptions" :key="s.id" :value="s.id">{{ s.name }}</option>
              </select>
            </div>
            <div>
              <span class="field-label">{{ t("settings.automations.intakeKey") }}</span>
              <div class="flex items-center gap-2">
                <code class="field-control flex items-center !bg-dashboardBg text-xs truncate" dir="ltr">{{ settingsQuery.data.value.intake_key_hint ? `sli_••••${settingsQuery.data.value.intake_key_hint}` : t("settings.automations.noKey") }}</code>
                <button v-if="editable" type="button" class="details-btn-light h-10 shrink-0" @click="showRotate = true">
                  {{ settingsQuery.data.value.intake_key_hint ? t("settings.automations.rotateKey") : t("settings.automations.generateKey") }}
                </button>
              </div>
            </div>
          </div>
          <div v-if="newKey" class="rounded-lg bg-warning/15 text-[#92400E] text-sm p-3 flex flex-col gap-2" role="status">
            <p class="font-medium">{{ t("settings.automations.keyOnce") }}</p>
            <div class="flex items-center gap-2">
              <code class="flex-1 bg-white rounded px-2 py-1 text-xs break-all select-all" dir="ltr">{{ newKey }}</code>
              <button type="button" class="details-btn-outline !h-8 shrink-0" @click="copy(newKey)">{{ t("buttons.copy") }}</button>
            </div>
          </div>
          <details class="text-sm">
            <summary class="cursor-pointer text-primary-700">{{ t("settings.automations.howToConnect") }}</summary>
            <p class="text-neural-400 mt-2">{{ t("settings.automations.endpoint") }}: <code dir="ltr" class="break-all">{{ INTAKE_URL || "—" }}</code></p>
            <pre class="mt-2 bg-dashboardBg rounded-lg p-3 text-xs overflow-x-auto" dir="ltr">{{ example }}</pre>
            <p class="text-neural-400 mt-2">{{ t("settings.automations.fields") }}</p>
          </details>
        </section>
      </fieldset>

      <div v-if="editable" class="flex items-center gap-3">
        <MainButton type="submit" text="buttons.save" :loading="saving" :disabled="!dirty" />
        <button v-if="dirty" type="button" class="details-btn-light" @click="load(settingsQuery.data.value)">{{ t("buttons.cancel") }}</button>
      </div>
      <p v-else class="text-xs text-neural-300">{{ t("settings.automations.ownerOnly") }}</p>
    </form>

    <ConfirmDialog
        v-model:visible="showRotate"
        :title="t('settings.automations.rotateTitle')"
        :message="t('settings.automations.rotateBody')"
        confirm-text="settings.automations.generateKey"
        :action="rotate"
    />

    <!-- run log -->
    <section class="flex flex-col gap-3">
      <div>
        <h3 class="text-sm font-semibold text-heading">{{ t("settings.automations.runs") }}</h3>
        <p class="text-sm text-neural-400">{{ t("settings.automations.runsHelp") }}</p>
      </div>
      <SkeletonRows v-if="runsQuery.isPending.value" :rows="4" />
      <StateBlock v-else-if="runsQuery.isError.value" kind="error" :error="runsQuery.error.value" @retry="runsQuery.refetch()" />
      <StateBlock v-else-if="!runsQuery.data.value?.data.length" kind="empty" icon="lucide:workflow" :title="t('settings.automations.noRuns')" />
      <template v-else>
        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead class="text-xs text-neural-400">
              <tr>
                <th scope="col" class="text-start font-medium pb-2">{{ t("settings.audit.when") }}</th>
                <th scope="col" class="text-start font-medium pb-2">{{ t("settings.automations.workflow") }}</th>
                <th scope="col" class="text-start font-medium pb-2">{{ t("settings.automations.status") }}</th>
                <th scope="col" class="text-start font-medium pb-2">{{ t("settings.automations.details") }}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-line">
              <tr v-for="run in runsQuery.data.value.data" :key="run.id" class="align-top">
                <td class="py-2 whitespace-nowrap">{{ formatDate(run.created_at) }}</td>
                <td class="py-2">
                  {{ label("settings", `automations.workflows.${run.workflow}`, run.workflow) }}
                  <router-link v-if="run.lead_id" :to="{ name: 'leadDetails', params: { id: run.lead_id } }" class="block text-xs text-primary-700 hover:underline">{{ t("settings.automations.openLead") }}</router-link>
                </td>
                <td class="py-2"><StatusBadge :value="run.status" :tone="run.status === 'success' ? 'success' : run.status === 'failed' ? 'danger' : 'neutral'" :label="t(`settings.automations.runStatus.${run.status}`)" /></td>
                <td class="py-2 text-xs text-neural-400">
                  <span v-if="run.error" class="text-danger break-words">{{ run.error }}</span>
                  <span v-else>{{ runDetail(run.summary) }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <Pagination v-model:page="page" v-model:page-size="pageSize" :total="runsQuery.data.value.total" />
      </template>
    </section>
  </div>
</template>
