<script setup lang="ts">
import { computed, ref } from "vue";
import { Icon } from "@iconify/vue";
import { toast } from "vue3-toastify";
import { useQueryClient } from "@tanstack/vue-query";
import StatusBadge from "@/components/UI/StatusBadge.vue";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useErrorMessage } from "@/composables/useErrorMessage";
import { useMembers } from "@/composables/useLookups";
import { TASK_TYPE_ICONS } from "@/constants/options";
import { taskService } from "@/services/api";
import type { Task, TaskWithLead } from "@/types/domain";
import { formatDate, fromNow, isOverdue } from "@/utils";
import { plusHours, tomorrowMorning } from "@/utils/datetime";

const props = withDefaults(defineProps<{ task: Task | TaskWithLead; showLead?: boolean; showAssignee?: boolean; canManage?: boolean }>(), {
  showLead: true,
  showAssignee: true,
  canManage: false,
});
const emit = defineEmits<{ (e: "edit", task: Task): void }>();

const { t } = useLocaleSettings();
const { notify } = useErrorMessage();
const { memberName } = useMembers();
const queryClient = useQueryClient();
const busy = ref(false);

const lead = computed(() => ("lead" in props.task ? props.task.lead : null));
const done = computed(() => props.task.status === "completed");
const overdue = computed(() => !done.value && isOverdue(props.task.due_at));

const run = async (fn: () => Promise<unknown>, successKey: string) => {
  busy.value = true;
  try {
    await fn();
    toast.success(t(successKey));
    ["tasks", "leads", "pipeline", "dashboard", "activities"].forEach((k) => queryClient.invalidateQueries({ queryKey: [k] }));
  } catch (e) {
    notify(e);
  } finally {
    busy.value = false;
  }
};

const complete = () => run(() => taskService.setStatus(props.task.id, "completed"), "tasks.completed");
const reopen = () => run(() => taskService.setStatus(props.task.id, "pending"), "tasks.reopened");
const snooze = (to: Date) => run(() => taskService.reschedule(props.task.id, to.toISOString()), "tasks.rescheduled");
</script>

<template>
  <div class="flex items-start gap-3 py-3" :class="{ 'opacity-70': done }">
    <span class="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" :class="overdue ? 'bg-danger/10 text-danger' : 'bg-primary-50 text-primary-700'">
      <Icon :icon="TASK_TYPE_ICONS[task.type] ?? 'lucide:square-check'" class="w-4 h-4" aria-hidden="true" />
    </span>
    <div class="flex-1 min-w-0">
      <p class="text-sm font-medium text-heading flex flex-wrap items-center gap-2">
        <span :class="{ 'line-through text-neural-300': done }" dir="auto">{{ task.title }}</span>
        <span class="text-xs font-normal text-neural-300">{{ t(`taskTypes.${task.type}`) }}</span>
        <span v-if="task.automation_key" class="inline-flex items-center gap-1 text-[11px] font-normal px-1.5 py-0.5 rounded bg-primary-50 text-primary-700" :title="t('tasks.automatedHint')">
          <Icon icon="lucide:workflow" class="w-3 h-3" aria-hidden="true" />{{ t("tasks.automated") }}
        </span>
      </p>
      <p class="text-xs mt-0.5 flex flex-wrap gap-x-2 gap-y-0.5">
        <span v-if="done" class="text-neural-300">{{ t("tasks.completedAt", { when: formatDate(task.completed_at) }) }}</span>
        <span v-else :class="overdue ? 'text-danger font-medium' : 'text-neural-300'" :title="formatDate(task.due_at)">
          <template v-if="overdue">{{ t("tasks.overdueLabel") }} · </template>{{ formatDate(task.due_at) }} ({{ fromNow(task.due_at) }})
        </span>
        <router-link v-if="showLead && lead" :to="{ name: 'leadDetails', params: { id: lead.id } }" class="text-primary-700 hover:underline" dir="auto">{{ lead.full_name }}</router-link>
        <span v-if="showAssignee" class="text-neural-300" dir="auto">· {{ memberName(task.assigned_to) }}</span>
      </p>
      <p v-if="task.description" class="text-xs text-neural-400 mt-1 whitespace-pre-line" dir="auto">{{ task.description }}</p>
    </div>
    <div class="flex flex-col sm:flex-row items-end sm:items-center gap-2 shrink-0">
      <StatusBadge v-if="!done" :value="task.priority" :label="t(`priorities.${task.priority}`)" class="hidden sm:inline-flex" />
      <StatusBadge v-if="task.status === 'in_progress'" value="in_progress" :label="t('taskStatuses.in_progress')" class="hidden sm:inline-flex" />
      <div v-if="canManage" class="flex items-center gap-1">
        <template v-if="!done">
          <button type="button" class="w-8 h-8 rounded-lg border border-line hover:bg-gray-200 flex items-center justify-center text-neural-400 disabled:opacity-50" :disabled="busy" :title="t('tasks.snoozeHour')" :aria-label="t('tasks.snoozeHour')" @click="snooze(plusHours(1, new Date(task.due_at)))">
            <Icon icon="lucide:alarm-clock-plus" class="w-4 h-4" aria-hidden="true" />
          </button>
          <button type="button" class="w-8 h-8 rounded-lg border border-line hover:bg-gray-200 flex items-center justify-center text-neural-400 disabled:opacity-50" :disabled="busy" :title="t('tasks.snoozeTomorrow')" :aria-label="t('tasks.snoozeTomorrow')" @click="snooze(tomorrowMorning())">
            <Icon icon="lucide:calendar-arrow-up" class="w-4 h-4" aria-hidden="true" />
          </button>
        </template>
        <button type="button" class="w-8 h-8 rounded-lg border border-line hover:bg-gray-200 flex items-center justify-center text-neural-400" :title="t('buttons.edit')" :aria-label="t('buttons.edit')" @click="emit('edit', task)">
          <Icon icon="lucide:pencil" class="w-4 h-4" aria-hidden="true" />
        </button>
        <button v-if="!done" type="button" class="h-8 px-3 rounded-lg bg-primary-700 text-[#fff] text-xs font-medium hover:bg-primary-600 disabled:opacity-50" :disabled="busy" @click="complete">
          {{ t("tasks.markDone") }}
        </button>
        <button v-else type="button" class="h-8 px-3 rounded-lg border border-line text-xs font-medium hover:bg-gray-200 disabled:opacity-50" :disabled="busy" @click="reopen">
          {{ t("tasks.reopen") }}
        </button>
      </div>
    </div>
  </div>
</template>
