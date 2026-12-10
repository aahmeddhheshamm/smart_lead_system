<script setup lang="ts">
import { computed, ref } from "vue";
import { useForm } from "vee-validate";
import * as yup from "yup";
import { toast } from "vue3-toastify";
import { useQueryClient } from "@tanstack/vue-query";
import FormField from "@/components/form/FormField.vue";
import MainButton from "@/components/buttons/MainButton.vue";
import LeadPicker from "@/modules/tasks/components/LeadPicker.vue";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useErrorMessage } from "@/composables/useErrorMessage";
import { useAuthorization } from "@/composables/useAuthorization";
import { useMembers, useOptions } from "@/composables/useLookups";
import { useAuthStore } from "@/store/auth";
import { P } from "@/config/permissions";
import { taskService } from "@/services/api";
import { TASK_PRIORITIES, TASK_STATUSES, TASK_TYPES, type Task, type TaskType } from "@/types/domain";
import { fromLocalInput, toLocalInput, tomorrowMorning } from "@/utils/datetime";

// Create (optionally for a given lead) or edit a task. Agents create tasks for themselves only;
// owners/managers can assign any active member (the backend re-checks lead access for agents).
const props = withDefaults(
    defineProps<{ task?: Task | null; leadId?: string | null; defaultType?: TaskType; defaultAssignee?: string | null }>(),
    { task: null, leadId: null, defaultType: "follow_up", defaultAssignee: null }
);
const emit = defineEmits<{ (e: "saved", task: Task): void; (e: "close"): void }>();

const { t } = useLocaleSettings();
const { message } = useErrorMessage();
const { can } = useAuthorization();
const auth = useAuthStore();
const queryClient = useQueryClient();
const { memberOptions } = useMembers();
const typeOptions = useOptions("taskTypes", TASK_TYPES);
const priorityOptions = useOptions("priorities", TASK_PRIORITIES);
const statusOptions = useOptions("taskStatuses", TASK_STATUSES);
const canAssignOthers = computed(() => can(P.tasksAssignOthers));
const isEdit = computed(() => !!props.task);

const schema = computed(() =>
    yup.object({
      title: yup.string().trim().required(t("validation.required")).max(200, t("validation.maxLength", { max: 200 })),
      type: yup.string().oneOf([...TASK_TYPES]).required(t("validation.required")),
      lead_id: yup.string().required(t("validation.required")),
      assigned_to: yup.string().required(t("validation.required")),
      due_at: yup.string().required(t("validation.required")),
      priority: yup.string().oneOf([...TASK_PRIORITIES]).required(),
      status: yup.string().oneOf([...TASK_STATUSES]).required(),
      description: yup.string().nullable().max(5000, t("validation.maxLength", { max: 5000 })),
    })
);

const { handleSubmit, isSubmitting } = useForm({
  validationSchema: schema,
  initialValues: {
    title: props.task?.title ?? (props.defaultType === "follow_up" ? t("tasks.defaultFollowUpTitle") : ""),
    type: props.task?.type ?? props.defaultType,
    lead_id: props.task?.lead_id ?? props.leadId ?? "",
    assigned_to: props.task?.assigned_to ?? (canAssignOthers.value ? props.defaultAssignee : null) ?? auth.userId ?? "",
    due_at: toLocalInput(props.task?.due_at ?? tomorrowMorning()),
    priority: props.task?.priority ?? "medium",
    status: props.task?.status ?? "pending",
    description: props.task?.description ?? "",
  },
});
const error = ref("");

const onSubmit = handleSubmit(async (v) => {
  error.value = "";
  const payload = {
    title: v.title,
    type: v.type as TaskType,
    assigned_to: v.assigned_to,
    due_at: fromLocalInput(v.due_at)!,
    priority: v.priority as Task["priority"],
    status: v.status as Task["status"],
    description: v.description || null,
  };
  try {
    const task = isEdit.value
        ? await taskService.update(props.task!.id, canAssignOthers.value ? payload : { ...payload, assigned_to: undefined })
        : await taskService.create(auth.organizationId!, { ...payload, lead_id: v.lead_id });
    toast.success(t("messages.saved"));
    // tasks drive next_follow_up_at, the timeline and the overdue counters
    ["tasks", "leads", "pipeline", "dashboard", "activities"].forEach((k) => queryClient.invalidateQueries({ queryKey: [k] }));
    emit("saved", task);
  } catch (e) {
    error.value = message(e);
  }
});
</script>

<template>
  <form novalidate class="grid grid-cols-1 sm:grid-cols-2 gap-x-4" @submit.prevent="onSubmit">
    <div class="sm:col-span-2">
      <FormField name="title" :label="t('fields.title')" required />
    </div>
    <div v-if="!leadId && !isEdit" class="sm:col-span-2">
      <LeadPicker name="lead_id" :label="t('fields.lead')" />
    </div>
    <FormField name="type" type="select" :label="t('fields.type')" :options="typeOptions" required />
    <FormField name="priority" type="select" :label="t('fields.priority')" :options="priorityOptions" required />
    <FormField name="due_at" type="datetime-local" :label="t('fields.dueAt')" required />
    <FormField v-if="canAssignOthers" name="assigned_to" type="select" :label="t('fields.assignedTo')" :options="memberOptions" required />
    <FormField v-if="isEdit" name="status" type="select" :label="t('fields.status')" :options="statusOptions" required />
    <div class="sm:col-span-2">
      <FormField name="description" type="textarea" :label="t('fields.description')" :rows="3" />
    </div>
    <p v-if="error" class="sm:col-span-2 mb-4 rounded-lg bg-danger/10 text-[#B91C1C] text-sm px-3 py-2" role="alert">{{ error }}</p>
    <div class="sm:col-span-2 flex justify-end gap-3 pt-3 border-t border-line">
      <button type="button" class="details-btn-light" :disabled="isSubmitting" @click="emit('close')">{{ t("buttons.cancel") }}</button>
      <MainButton type="submit" text="buttons.save" :loading="isSubmitting" />
    </div>
  </form>
</template>
