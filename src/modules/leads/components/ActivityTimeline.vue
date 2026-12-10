<script setup lang="ts">
import { computed, ref } from "vue";
import { useQuery, useQueryClient } from "@tanstack/vue-query";
import { Icon } from "@iconify/vue";
import { toast } from "vue3-toastify";
import MainButton from "@/components/buttons/MainButton.vue";
import SkeletonRows from "@/components/feedback/SkeletonRows.vue";
import StateBlock from "@/components/feedback/StateBlock.vue";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useErrorMessage } from "@/composables/useErrorMessage";
import { useMembers, useOptions, useSources, useStages } from "@/composables/useLookups";
import { useAuthStore } from "@/store/auth";
import { ACTIVITY_ICONS } from "@/constants/options";
import { activityService } from "@/services/api";
import { MANUAL_ACTIVITY_TYPES, type Activity, type ManualActivityType } from "@/types/domain";
import { formatDate, fromNow } from "@/utils";
import { describeActivity } from "@/modules/activities/describe";

// Chronological history. System events (stage, assignment, archive, tasks, notes) come from
// backend triggers and cannot be edited or deleted; users can log calls, meetings, etc.
const props = defineProps<{ leadId: string; canLog: boolean }>();
const { t, label, locale } = useLocaleSettings();
const { message } = useErrorMessage();
const auth = useAuthStore();
const queryClient = useQueryClient();
const { byId: stagesById, stageName } = useStages();
const { byId: sourcesById, sourceName } = useSources();
const { memberName } = useMembers();
const typeOptions = useOptions("activityTypes", MANUAL_ACTIVITY_TYPES);

const { data, isPending, isError, error, refetch } = useQuery({
  queryKey: computed(() => ["activities", props.leadId]),
  queryFn: () => activityService.forLead(props.leadId),
});
const items = computed<Activity[]>(() => data.value ?? []);

const ctx = {
  stageName: (id: string | null | undefined) => (id ? stageName(stagesById.value.get(id)) : "—"),
  sourceName: (id: string | null | undefined) => (id ? sourceName(sourcesById.value.get(id)) : "—"),
  memberName,
  label: (group: string, key: string | null | undefined) => label(group, key),
  list: (items: string[]) => new Intl.ListFormat(locale.value, { type: "conjunction" }).format(items),
};
const describe = (a: Activity) => {
  const d = describeActivity(a, ctx);
  return t(d.key, d.params);
};

const logType = ref<ManualActivityType>("call");
const body = ref("");
const saving = ref(false);
const formError = ref("");

const log = async () => {
  saving.value = true;
  formError.value = "";
  try {
    await activityService.log(auth.organizationId!, props.leadId, logType.value, body.value);
    body.value = "";
    toast.success(t("timeline.logged"));
    queryClient.invalidateQueries({ queryKey: ["activities", props.leadId] });
  } catch (e) {
    formError.value = message(e);
  } finally {
    saving.value = false;
  }
};
</script>

<template>
  <div class="flex flex-col gap-4">
    <form v-if="canLog" class="rounded-lg border border-line p-3 flex flex-col gap-2" @submit.prevent="log">
      <fieldset>
        <legend class="text-xs font-medium text-neural-300 mb-2">{{ t("timeline.logInteraction") }}</legend>
        <div class="flex flex-wrap gap-1.5">
          <label
              v-for="o in typeOptions"
              :key="o.id"
              class="h-8 px-3 rounded-lg text-xs flex items-center gap-1.5 border cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary-700"
              :class="logType === o.id ? 'bg-primary-700 text-[#fff] border-primary-700' : 'border-line text-neural-400 hover:bg-gray-200'"
          >
            <input v-model="logType" type="radio" name="activity-type" :value="o.id" class="sr-only" />
            <Icon :icon="ACTIVITY_ICONS[o.id] ?? 'lucide:circle'" class="w-3.5 h-3.5" aria-hidden="true" />{{ o.name }}
          </label>
        </div>
      </fieldset>
      <label for="activity-body" class="sr-only">{{ t("fields.details") }}</label>
      <textarea id="activity-body" v-model="body" rows="2" maxlength="5000" dir="auto" class="field-control" :placeholder="t('timeline.bodyPlaceholder')" />
      <p v-if="formError" class="text-xs text-danger" role="alert">{{ formError }}</p>
      <div class="flex justify-end">
        <MainButton type="submit" text="timeline.log" :loading="saving" class="!h-9" />
      </div>
    </form>

    <SkeletonRows v-if="isPending" :rows="4" />
    <StateBlock v-else-if="isError" kind="error" compact :error="error" @retry="refetch()" />
    <ol v-else class="relative border-s border-line ms-4">
      <li v-for="a in items" :key="a.id" class="ms-6 pb-5 last:pb-0">
        <span class="absolute -start-4 flex items-center justify-center w-8 h-8 rounded-full bg-white border border-line text-primary-700">
          <Icon :icon="ACTIVITY_ICONS[a.type] ?? 'lucide:dot'" class="w-4 h-4" aria-hidden="true" />
        </span>
        <p class="text-sm text-heading">{{ describe(a) }}</p>
        <p v-if="a.body" class="text-sm text-neural-400 mt-1 whitespace-pre-line break-words bg-gray-300 rounded-lg px-3 py-2" dir="auto">{{ a.body }}</p>
        <p class="text-xs text-neural-300 mt-1">
          <span dir="auto">{{ a.actor_id ? memberName(a.actor_id) : t("timeline.system") }}</span>
          · <time :datetime="a.created_at" :title="formatDate(a.created_at)">{{ fromNow(a.created_at) }}</time>
        </p>
      </li>
      <li v-if="!items.length" class="ms-6 text-sm text-neural-300">{{ t("timeline.empty") }}</li>
    </ol>
  </div>
</template>
