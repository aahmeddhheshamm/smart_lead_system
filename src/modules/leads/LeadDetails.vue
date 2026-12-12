<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useQuery, useQueryClient } from "@tanstack/vue-query";
import { Icon } from "@iconify/vue";
import { toast } from "vue3-toastify";
import MainButton from "@/components/buttons/MainButton.vue";
import MainModal from "@/components/UI/modals/MainModal.vue";
import ConfirmDialog from "@/components/UI/modals/ConfirmDialog.vue";
import UserAvatar from "@/components/UI/UserAvatar.vue";
import StatusBadge from "@/components/UI/StatusBadge.vue";
import SkeletonRows from "@/components/feedback/SkeletonRows.vue";
import StateBlock from "@/components/feedback/StateBlock.vue";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useAuthorization } from "@/composables/useAuthorization";
import { useMembers, useSources, useStages } from "@/composables/useLookups";
import { P } from "@/config/permissions";
import { leadService, taskService, type AppError } from "@/services/api";
import type { Task, TaskType } from "@/types/domain";
import { formatBudget, formatDate, formatDay, formatMoney, formatNumber, fromNow, isOverdue } from "@/utils";
import { telUrl } from "@/utils/phone";
import LeadForm from "@/modules/leads/components/LeadForm.vue";
import StageBadge from "@/modules/leads/components/StageBadge.vue";
import QuickActions from "@/modules/leads/components/QuickActions.vue";
import AssignDialog from "@/modules/leads/components/AssignDialog.vue";
import MoveStageDialog from "@/modules/leads/components/MoveStageDialog.vue";
import NotesPanel from "@/modules/leads/components/NotesPanel.vue";
import ActivityTimeline from "@/modules/leads/components/ActivityTimeline.vue";
import LeadInsightCard from "@/modules/leads/components/LeadInsightCard.vue";
import TaskForm from "@/modules/tasks/components/TaskForm.vue";
import TaskItem from "@/modules/tasks/components/TaskItem.vue";

const { t } = useLocaleSettings();
const { can, canDo, canWrite } = useAuthorization();
const route = useRoute();
const router = useRouter();
const queryClient = useQueryClient();
const id = computed(() => String(route.params.id));

const { byId: stagesById } = useStages();
const { byId: sourcesById, sourceName } = useSources();
const { memberName } = useMembers();

const { data: lead, isPending, isError, error, refetch } = useQuery({
  queryKey: computed(() => ["leads", id.value, "detail"]),
  queryFn: () => leadService.get(id.value),
});
const { data: tasksData, isPending: tasksPending } = useQuery({
  queryKey: computed(() => ["tasks", "lead", id.value]),
  queryFn: () => taskService.forLead(id.value),
  enabled: computed(() => !!lead.value),
});
const openTasks = computed<Task[]>(() => (tasksData.value ?? []).filter((x) => x.status !== "completed"));
const doneTasks = computed<Task[]>(() => (tasksData.value ?? []).filter((x) => x.status === "completed"));

const stage = computed(() => (lead.value ? stagesById.value.get(lead.value.stage_id) : undefined));
const isClosed = computed(() => !!stage.value && (stage.value.is_won || stage.value.is_lost));
const archived = computed(() => !!lead.value?.archived_at);
const canEdit = computed(() => canDo(P.leadsUpdate));

const notFound = computed(() => (error.value as AppError | null)?.code === "NOT_FOUND");

/* ---------- dialogs ---------- */
const showEdit = ref(false);
const showMove = ref(false);
const showAssign = ref(false);
const showArchive = ref(false);
const showTask = ref(false);
const editingTask = ref<Task | null>(null);
const newTaskType = ref<TaskType>("follow_up");
const notesPanel = ref<InstanceType<typeof NotesPanel> | null>(null);

const openTask = (task: Task | null = null, type: TaskType = "follow_up") => {
  editingTask.value = task;
  newTaskType.value = type;
  showTask.value = true;
};
const focusNote = async () => {
  await nextTick();
  notesPanel.value?.focus();
  document.getElementById("notes")?.scrollIntoView({ behavior: "smooth", block: "start" });
};

const archiveAction = async () => {
  if (archived.value) await leadService.restore(id.value);
  else await leadService.archive(id.value);
  toast.success(archived.value ? t("leads.restored") : t("leads.archived"));
  ["leads", "pipeline", "dashboard", "activities"].forEach((k) => queryClient.invalidateQueries({ queryKey: [k] }));
};
</script>

<template>
  <div class="flex flex-col gap-4">
    <SkeletonRows v-if="isPending" :rows="6" height="h-20" />

    <div v-else-if="isError || !lead" class="card">
      <StateBlock v-if="notFound" kind="empty" icon="lucide:search-x" :title="t('leads.notFoundTitle')" :message="t('leads.notFoundBody')">
        <router-link :to="{ name: 'leads' }" class="details-btn-outline inline-flex items-center !h-9">{{ t("buttons.backToLeads") }}</router-link>
      </StateBlock>
      <StateBlock v-else kind="error" :error="error" @retry="refetch()" />
    </div>

    <template v-else>
      <MainModal v-model:visible="showEdit" header-title="leads.editLead" position="right" width="min(46rem, 100vw)">
        <LeadForm v-if="showEdit" :lead="lead" @saved="showEdit = false" @close="showEdit = false" @open="(lid) => { showEdit = false; router.push({ name: 'leadDetails', params: { id: lid } }) }" />
      </MainModal>
      <MoveStageDialog v-model:visible="showMove" :lead="lead" />
      <AssignDialog v-model:visible="showAssign" :lead="lead" />
      <ConfirmDialog
          v-model:visible="showArchive"
          :title="archived ? t('leads.restoreTitle') : t('leads.archiveTitle')"
          :message="archived ? t('leads.restoreBody', { name: lead.full_name }) : t('leads.archiveBody', { name: lead.full_name })"
          :confirm-text="archived ? 'leads.restore' : 'leads.archive'"
          :danger="!archived"
          :action="archiveAction"
      />
      <MainModal v-model:visible="showTask" :header-title="editingTask ? 'tasks.editTask' : 'tasks.newTask'" width="36rem">
        <TaskForm v-if="showTask" :task="editingTask" :lead-id="lead.id" :default-type="newTaskType" :default-assignee="lead.assigned_to" @saved="showTask = false" @close="showTask = false" />
      </MainModal>

      <nav :aria-label="t('navbar.breadcrumb')" class="text-sm text-neural-300">
        <router-link :to="{ name: 'leads' }" class="hover:text-primary-700">{{ t("nav.leads") }}</router-link>
        <span class="mx-1.5" aria-hidden="true">/</span>
        <span class="text-heading" dir="auto" aria-current="page">{{ lead.full_name }}</span>
      </nav>

      <div v-if="archived" class="rounded-lg bg-gray-200 text-neural-400 text-sm px-4 py-2 flex items-center gap-2" role="status">
        <Icon icon="lucide:archive" class="w-4 h-4" aria-hidden="true" />
        {{ t("leads.archivedBanner", { when: formatDate(lead.archived_at) }) }}
      </div>

      <!-- contact summary -->
      <section class="card p-4 sm:p-5">
        <div class="flex flex-col xl:flex-row xl:items-start justify-between gap-4">
          <div class="flex items-start gap-4 min-w-0">
            <UserAvatar :name="lead.full_name" size="lg" />
            <div class="min-w-0">
              <h2 class="text-xl font-bold break-words" dir="auto">{{ lead.full_name }}</h2>
              <p class="text-sm text-neural-400 mt-0.5 flex flex-wrap gap-x-3">
                <a :href="telUrl(lead.phone_normalized || lead.phone) ?? undefined" class="hover:text-primary-700" dir="ltr">{{ lead.phone }}</a>
                <a v-if="lead.email" :href="`mailto:${lead.email}`" class="hover:text-primary-700 break-all" dir="ltr">{{ lead.email }}</a>
              </p>
              <div class="flex flex-wrap items-center gap-2 mt-2">
                <span class="inline-flex items-center px-2 py-1 rounded-md border border-line"><StageBadge :stage-id="lead.stage_id" /></span>
                <StatusBadge v-if="stage?.is_won" value="won" :label="t('leads.wonOn', { date: formatDate(lead.closed_at, 'date') })" />
                <StatusBadge v-if="stage?.is_lost" value="lost" :label="t('leads.lostOn', { date: formatDate(lead.closed_at, 'date') })" />
              </div>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <MainButton v-if="canEdit && !archived" text="leads.changeStage" @action="showMove = true" />
            <button v-if="canEdit" type="button" class="details-btn-outline" @click="showEdit = true">{{ t("buttons.edit") }}</button>
            <button v-if="canDo(P.leadsAssign) && !archived" type="button" class="details-btn-light" @click="showAssign = true">{{ t("leads.assign") }}</button>
            <button v-if="canDo(P.leadsArchive)" type="button" :class="archived ? 'details-btn-light' : 'details-btn-danger'" @click="showArchive = true">
              {{ archived ? t("leads.restore") : t("leads.archive") }}
            </button>
          </div>
        </div>
        <QuickActions class="mt-4 pt-4 border-t border-line" :lead="lead" :can-edit="canWrite" @note="focusNote" @follow-up="openTask(null, 'follow_up')" />
      </section>

      <div class="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_22rem] gap-4 items-start">
        <div class="flex flex-col gap-4 min-w-0">
          <!-- tasks -->
          <section class="card p-4 sm:p-5" aria-labelledby="tasks-heading">
            <div class="flex items-center justify-between gap-2 mb-2">
              <h2 id="tasks-heading" class="text-base font-semibold">{{ t("leads.tasksAndFollowUps") }}</h2>
              <button v-if="canWrite" type="button" class="text-sm font-medium text-primary-700 hover:underline" @click="openTask(null, 'call')">+ {{ t("tasks.newTask") }}</button>
            </div>
            <SkeletonRows v-if="tasksPending" :rows="2" />
            <template v-else>
              <div v-if="openTasks.length" class="divide-y divide-line">
                <TaskItem v-for="task in openTasks" :key="task.id" :task="task" :show-lead="false" :can-manage="canWrite" @edit="(x) => openTask(x)" />
              </div>
              <div v-else-if="!isClosed && !archived" class="rounded-lg bg-warning/15 text-[#92400E] text-sm px-3 py-2 flex flex-wrap items-center justify-between gap-2" role="status">
                <span class="flex items-center gap-2"><Icon icon="lucide:triangle-alert" class="w-4 h-4" aria-hidden="true" />{{ t("leads.noNextStep") }}</span>
                <button v-if="canWrite" type="button" class="font-medium underline" @click="openTask(null, 'follow_up')">{{ t("leads.scheduleFollowUp") }}</button>
              </div>
              <p v-else class="text-sm text-neural-300">{{ t("tasks.noOpenTasks") }}</p>
              <details v-if="doneTasks.length" class="mt-3">
                <summary class="text-xs text-neural-300 cursor-pointer">{{ t("tasks.completedCount", { count: doneTasks.length }) }}</summary>
                <div class="divide-y divide-line">
                  <TaskItem v-for="task in doneTasks" :key="task.id" :task="task" :show-lead="false" :can-manage="canWrite" @edit="(x) => openTask(x)" />
                </div>
              </details>
            </template>
          </section>

          <section id="notes" class="card p-4 sm:p-5" aria-labelledby="notes-heading">
            <h2 id="notes-heading" class="text-base font-semibold mb-3">{{ t("notes.title") }}</h2>
            <NotesPanel ref="notesPanel" :lead-id="lead.id" :can-add="canWrite" />
          </section>

          <section class="card p-4 sm:p-5" aria-labelledby="timeline-heading">
            <h2 id="timeline-heading" class="text-base font-semibold mb-3">{{ t("timeline.title") }}</h2>
            <ActivityTimeline :lead-id="lead.id" :can-log="canWrite" />
          </section>
        </div>

        <aside class="flex flex-col gap-4 min-w-0">
          <section class="card p-4 sm:p-5" aria-labelledby="ownership-heading">
            <h2 id="ownership-heading" class="text-base font-semibold mb-3">{{ t("leads.ownership") }}</h2>
            <dl class="flex flex-col gap-3 text-sm">
              <div class="flex items-center justify-between gap-3">
                <dt class="text-neural-300">{{ t("fields.assignedAgent") }}</dt>
                <dd class="text-heading flex items-center gap-2 min-w-0">
                  <UserAvatar v-if="lead.assigned_to" :name="memberName(lead.assigned_to)" size="xs" />
                  <span class="truncate" dir="auto">{{ memberName(lead.assigned_to) }}</span>
                </dd>
              </div>
              <div class="flex items-center justify-between gap-3">
                <dt class="text-neural-300">{{ t("fields.nextFollowUp") }}</dt>
                <dd :class="lead.next_follow_up_at && isOverdue(lead.next_follow_up_at) ? 'text-danger font-medium' : 'text-heading'" :title="formatDate(lead.next_follow_up_at)">
                  {{ lead.next_follow_up_at ? fromNow(lead.next_follow_up_at) : "—" }}
                </dd>
              </div>
              <div class="flex items-center justify-between gap-3">
                <dt class="text-neural-300">{{ t("fields.source") }}</dt>
                <dd class="text-heading">{{ lead.source_id ? sourceName(sourcesById.get(lead.source_id)) : "—" }}</dd>
              </div>
              <div class="flex items-center justify-between gap-3">
                <dt class="text-neural-300">{{ t("fields.createdAt") }}</dt>
                <dd class="text-heading">{{ formatDate(lead.created_at, "date") }}</dd>
              </div>
              <div class="flex items-center justify-between gap-3">
                <dt class="text-neural-300">{{ t("fields.updatedAt") }}</dt>
                <dd class="text-heading" :title="formatDate(lead.updated_at)">{{ fromNow(lead.updated_at) }}</dd>
              </div>
              <div v-if="lead.deal_value != null" class="flex items-center justify-between gap-3">
                <dt class="text-neural-300">{{ t("fields.dealValue") }}</dt>
                <dd class="text-heading" dir="ltr">{{ formatMoney(lead.deal_value) }}</dd>
              </div>
              <div v-if="lead.lost_reason" class="pt-3 border-t border-line">
                <dt class="text-neural-300">{{ t("fields.lostReason") }}</dt>
                <dd class="text-heading mt-0.5">{{ t(`lostReasons.${lead.lost_reason}`) }}</dd>
                <dd v-if="lead.lost_note" class="text-neural-400 mt-1 whitespace-pre-line" dir="auto">{{ lead.lost_note }}</dd>
              </div>
            </dl>
          </section>

          <LeadInsightCard :lead-id="lead.id" :can-request="canWrite && !archived" />

          <section class="card p-4 sm:p-5" aria-labelledby="requirements-heading">
            <h2 id="requirements-heading" class="text-base font-semibold mb-3">{{ t("leads.sections.requirements") }}</h2>
            <dl class="grid grid-cols-2 gap-3 text-sm">
              <div><dt class="text-xs text-neural-300">{{ t("fields.purpose") }}</dt><dd class="text-heading">{{ lead.purpose ? t(`purposes.${lead.purpose}`) : "—" }}</dd></div>
              <div><dt class="text-xs text-neural-300">{{ t("fields.propertyType") }}</dt><dd class="text-heading">{{ lead.property_type ? t(`propertyTypes.${lead.property_type}`) : "—" }}</dd></div>
              <div class="col-span-2"><dt class="text-xs text-neural-300">{{ t("fields.budget") }}</dt><dd class="text-heading" dir="ltr">{{ formatBudget(lead.budget_min, lead.budget_max) }}</dd></div>
              <div><dt class="text-xs text-neural-300">{{ t("fields.bedrooms") }}</dt><dd class="text-heading">{{ lead.bedrooms != null ? formatNumber(lead.bedrooms) : "—" }}</dd></div>
              <div><dt class="text-xs text-neural-300">{{ t("fields.expectedDelivery") }}</dt><dd class="text-heading">{{ formatDay(lead.expected_delivery_date) }}</dd></div>
              <div class="col-span-2">
                <dt class="text-xs text-neural-300">{{ t("fields.preferredAreas") }}</dt>
                <dd class="flex flex-wrap gap-1.5 mt-1">
                  <span v-for="area in lead.preferred_locations" :key="area" class="text-xs px-2 py-1 rounded-md bg-primary-50 text-primary-700" dir="auto">{{ area }}</span>
                  <span v-if="!lead.preferred_locations.length" class="text-heading">—</span>
                </dd>
              </div>
              <div v-if="lead.description" class="col-span-2 pt-3 border-t border-line">
                <dt class="text-xs text-neural-300">{{ t("fields.requirements") }}</dt>
                <dd class="text-heading whitespace-pre-line break-words mt-1" dir="auto">{{ lead.description }}</dd>
              </div>
            </dl>
          </section>
          <p v-if="!can(P.leadsUpdate)" class="text-xs text-neural-300">{{ t("leads.readOnlyHint") }}</p>
        </aside>
      </div>
    </template>
  </div>
</template>
