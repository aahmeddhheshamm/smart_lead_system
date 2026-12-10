<script setup lang="ts">
import { computed, ref } from "vue";
import { useQuery } from "@tanstack/vue-query";
import { Icon } from "@iconify/vue";
import { toast } from "vue3-toastify";
import StatusBadge from "@/components/UI/StatusBadge.vue";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useErrorMessage } from "@/composables/useErrorMessage";
import { automationService } from "@/services/api";
import { formatDate, fromNow } from "@/utils";

// Lead score written by the n8n "Lead scoring" workflow. It is a suggestion: signals and the next
// action are keys translated here, so the same result reads correctly in Arabic and English.
const props = defineProps<{ leadId: string; canRequest: boolean }>();
const { t, label } = useLocaleSettings();
const { notify } = useErrorMessage();

const waiting = ref(false);
const { data: insight, refetch } = useQuery({
  queryKey: computed(() => ["lead-insight", props.leadId]),
  queryFn: () => automationService.latestInsight(props.leadId),
});

const before = ref<string | null>(null);
const rescore = async () => {
  try {
    before.value = insight.value?.id ?? null;
    const res = await automationService.requestScoring(props.leadId);
    if (!res.queued && res.reason !== "already_queued") return;
    waiting.value = true;
    toast.info(t("insights.queued"));
    // poll until n8n has written the new result (usually a second or two)
    const started = Date.now();
    const stop = setInterval(async () => {
      await refetch();
      if (insight.value?.id !== before.value || Date.now() - started > 30_000) {
        waiting.value = false;
        clearInterval(stop);
      }
    }, 2000);
  } catch (e) {
    notify(e);
  }
};

const tone = computed(() => (insight.value?.temperature === "hot" ? "danger" : insight.value?.temperature === "warm" ? "warn" : "neutral"));
const bar = computed(() => (insight.value?.temperature === "hot" ? "bg-danger" : insight.value?.temperature === "warm" ? "bg-warning" : "bg-neural-200"));
</script>

<template>
  <section class="card p-4 sm:p-5" aria-labelledby="insight-heading">
    <div class="flex items-center justify-between gap-2 mb-3">
      <h2 id="insight-heading" class="text-base font-semibold flex items-center gap-2"><Icon icon="lucide:sparkles" class="w-4 h-4 text-primary-700" aria-hidden="true" />{{ t("insights.title") }}</h2>
      <button v-if="canRequest" type="button" class="text-sm font-medium text-primary-700 hover:underline disabled:opacity-50 inline-flex items-center gap-1" :disabled="waiting" @click="rescore">
        <Icon icon="lucide:refresh-cw" class="w-3.5 h-3.5" :class="{ 'animate-spin': waiting }" aria-hidden="true" />{{ insight ? t("insights.rescore") : t("insights.score") }}
      </button>
    </div>

    <p v-if="!insight" class="text-sm text-neural-300">{{ waiting ? t("insights.working") : t("insights.none") }}</p>
    <template v-else>
      <div class="flex items-center gap-3">
        <span class="text-3xl font-bold text-heading tabular-nums" dir="ltr">{{ insight.score }}</span>
        <div class="flex-1">
          <div class="h-2 rounded-full bg-gray-200 overflow-hidden" role="meter" :aria-valuenow="insight.score" aria-valuemin="0" aria-valuemax="100" :aria-label="t('insights.score')">
            <div class="h-full rounded-full" :class="bar" :style="{ width: `${insight.score}%` }" />
          </div>
        </div>
        <StatusBadge :tone="tone" :label="t(`insights.temperatures.${insight.temperature}`)" />
      </div>
      <p v-if="insight.next_action" class="mt-3 text-sm text-heading">
        <span class="text-neural-300">{{ t("insights.nextAction") }}:</span> {{ label("insights", `actions.${insight.next_action}`, insight.next_action) }}
      </p>
      <ul v-if="insight.signals.length" class="mt-3 flex flex-wrap gap-1.5">
        <li v-for="s in insight.signals" :key="s" class="text-xs px-2 py-1 rounded-md" :class="s === 'low_intent_language' ? 'bg-gray-200 text-neural-400' : 'bg-primary-50 text-primary-700'">
          {{ label("insights", `signals.${s}`, s) }}
        </li>
      </ul>
      <p class="mt-3 text-xs text-neural-300" :title="formatDate(insight.created_at)">{{ t("insights.updated", { when: fromNow(insight.created_at) }) }} · {{ insight.model }}</p>
    </template>
  </section>
</template>
