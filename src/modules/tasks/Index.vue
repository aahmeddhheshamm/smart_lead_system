<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { keepPreviousData, useQuery } from "@tanstack/vue-query";
import MainButton from "@/components/buttons/MainButton.vue";
import MainModal from "@/components/UI/modals/MainModal.vue";
import Pagination from "@/components/data/Pagination.vue";
import StateBlock from "@/components/feedback/StateBlock.vue";
import SkeletonRows from "@/components/feedback/SkeletonRows.vue";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useAuthorization } from "@/composables/useAuthorization";
import { useMembers, useOrgId } from "@/composables/useLookups";
import { useAuthStore } from "@/store/auth";
import { P } from "@/config/permissions";
import { taskService, type TaskView } from "@/services/api";
import type { Task } from "@/types/domain";
import { formatNumber } from "@/utils";
import TaskItem from "@/modules/tasks/components/TaskItem.vue";
import TaskForm from "@/modules/tasks/components/TaskForm.vue";

const { t } = useLocaleSettings();
const { can, canWrite } = useAuthorization();
const auth = useAuthStore();
const orgId = useOrgId();
const { memberOptions } = useMembers();

// "mine" = assigned to me; "team" (owner/manager) = everything RLS shows, optionally one member
const scope = ref<"mine" | "team">("mine");
const member = ref("");
const view = ref<TaskView>("today");
const page = ref(1);
const pageSize = ref(20);
watch([scope, member, view, pageSize], () => (page.value = 1));

const assignedTo = computed(() => (scope.value === "mine" ? auth.userId : member.value || null));

const { data, isPending, isError, error, refetch } = useQuery({
  queryKey: computed(() => ["tasks", orgId.value, "list", view.value, assignedTo.value, page.value, pageSize.value]),
  queryFn: () => taskService.list(orgId.value, { view: view.value, assignedTo: assignedTo.value, page: page.value, pageSize: pageSize.value }),
  enabled: computed(() => !!orgId.value),
  placeholderData: keepPreviousData,
});
const { data: counts } = useQuery({
  queryKey: computed(() => ["tasks", orgId.value, "counts", assignedTo.value]),
  queryFn: () => taskService.counts(orgId.value, assignedTo.value),
  enabled: computed(() => !!orgId.value),
});

const tabs = computed(() => [
  { key: "today" as const, count: counts.value?.today },
  { key: "overdue" as const, count: counts.value?.overdue, danger: true },
  { key: "upcoming" as const, count: counts.value?.upcoming },
  { key: "completed" as const, count: undefined },
]);

const showForm = ref(false);
const editing = ref<Task | null>(null);
const openForm = (task: Task | null = null) => {
  editing.value = task;
  showForm.value = true;
};
</script>

<template>
  <div class="flex flex-col gap-4">
    <MainModal v-model:visible="showForm" :header-title="editing ? 'tasks.editTask' : 'tasks.newTask'" width="36rem">
      <TaskForm v-if="showForm" :task="editing" default-type="call" @saved="showForm = false" @close="showForm = false" />
    </MainModal>

    <section class="card p-4 sm:p-5">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          <div v-if="can(P.tasksViewAll)" class="inline-flex rounded-lg border border-line overflow-hidden" role="group" :aria-label="t('tasks.scope')">
            <button v-for="s in (['mine', 'team'] as const)" :key="s" type="button" class="h-10 px-4 text-sm font-medium" :class="scope === s ? 'bg-primary-700 text-[#fff]' : 'bg-white text-neural-400 hover:bg-gray-200'" :aria-pressed="scope === s" @click="scope = s">
              {{ t(`tasks.scopes.${s}`) }}
            </button>
          </div>
          <select v-if="scope === 'team'" v-model="member" class="field-control w-52" :aria-label="t('fields.assignedTo')">
            <option value="">{{ t("tasks.everyone") }}</option>
            <option v-for="m in memberOptions" :key="m.id" :value="m.id">{{ m.name }}</option>
          </select>
        </div>
        <MainButton v-if="canWrite" text="tasks.newTask" is-add-btn @action="openForm()" />
      </div>

      <div class="mt-4 flex gap-1 overflow-x-auto border-b border-line" role="tablist" :aria-label="t('nav.tasks')">
        <button
            v-for="tab in tabs"
            :key="tab.key"
            type="button"
            role="tab"
            :aria-selected="view === tab.key"
            class="h-10 px-4 text-sm font-medium whitespace-nowrap border-b-2 -mb-px flex items-center gap-2"
            :class="view === tab.key ? 'border-primary-700 text-primary-700' : 'border-transparent text-neural-400 hover:text-heading'"
            @click="view = tab.key"
        >
          {{ t(`tasks.views.${tab.key}`) }}
          <span v-if="tab.count != null" class="min-w-5 h-5 px-1.5 rounded-full text-xs flex items-center justify-center" :class="tab.danger && tab.count ? 'bg-danger text-[#fff]' : 'bg-gray-200 text-neural-400'">{{ formatNumber(tab.count) }}</span>
        </button>
      </div>

      <div role="tabpanel" class="pt-2">
        <SkeletonRows v-if="isPending" :rows="5" class="pt-3" />
        <StateBlock v-else-if="isError" kind="error" :error="error" @retry="refetch()" />
        <StateBlock v-else-if="!data?.data.length" kind="empty" icon="lucide:calendar-check" :title="t(`tasks.empty.${view}.title`)" :message="t(`tasks.empty.${view}.body`)" />
        <template v-else>
          <div class="divide-y divide-line">
            <TaskItem v-for="task in data.data" :key="task.id" :task="task" :show-assignee="scope === 'team'" :can-manage="canWrite" @edit="openForm" />
          </div>
          <Pagination v-model:page="page" v-model:page-size="pageSize" :total="data.total" />
        </template>
      </div>
    </section>
  </div>
</template>
