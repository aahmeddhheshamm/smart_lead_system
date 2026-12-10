<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useForm } from "vee-validate";
import { useQueryClient } from "@tanstack/vue-query";
import { toast } from "vue3-toastify";
import { Icon } from "@iconify/vue";
import FormField from "@/components/form/FormField.vue";
import TagsField from "@/components/form/TagsField.vue";
import MainButton from "@/components/buttons/MainButton.vue";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useErrorMessage } from "@/composables/useErrorMessage";
import { useAuthorization } from "@/composables/useAuthorization";
import { useMembers, useOptions, useSources, useStages } from "@/composables/useLookups";
import { useAuthStore } from "@/store/auth";
import { P } from "@/config/permissions";
import { AppError, isDuplicateWarning, leadService, taskService } from "@/services/api";
import { LEAD_PURPOSES, PROPERTY_TYPES, type DuplicateReport, type Lead } from "@/types/domain";
import { debounce, formatDate } from "@/utils";
import { looksLikePhone } from "@/utils/phone";
import { leadSchema, toLeadInput, type LeadFormValues } from "@/modules/leads/schemas";

const props = defineProps<{ lead?: Lead | null }>();
const emit = defineEmits<{ (e: "saved", lead: Lead): void; (e: "close"): void; (e: "open", id: string): void }>();

const { t } = useLocaleSettings();
const { message } = useErrorMessage();
const { can } = useAuthorization();
const auth = useAuthStore();
const queryClient = useQueryClient();
const isEdit = computed(() => !!props.lead);

const { sourceOptions } = useSources();
const { stageOptions } = useStages();
const { memberOptions, memberName } = useMembers();
const purposeOptions = useOptions("purposes", LEAD_PURPOSES);
const propertyTypeOptions = useOptions("propertyTypes", PROPERTY_TYPES);
const canAssign = computed(() => can(P.leadsAssign));

const initial = (): LeadFormValues & { assign_to_me: boolean; follow_up_at: string } => {
  const l = props.lead;
  return {
    full_name: l?.full_name ?? "",
    phone: l?.phone ?? "",
    email: l?.email ?? "",
    source_id: l?.source_id ?? "",
    assigned_to: l?.assigned_to ?? "",
    stage_id: "",
    purpose: l?.purpose ?? "",
    property_type: l?.property_type ?? "",
    preferred_locations: [...(l?.preferred_locations ?? [])],
    budget_min: l?.budget_min ?? null,
    budget_max: l?.budget_max ?? null,
    bedrooms: l?.bedrooms ?? null,
    expected_delivery_date: l?.expected_delivery_date ?? "",
    description: l?.description ?? "",
    // agents may create a lead unassigned or for themselves only
    assign_to_me: true,
    follow_up_at: "",
  };
};

const { handleSubmit, values, isSubmitting, setFieldError, setFieldValue } = useForm({
  validationSchema: computed(() => leadSchema(t)),
  initialValues: initial(),
});

/* ---------- duplicate check while typing (warning only, never a block) ---------- */
const duplicates = ref<DuplicateReport | null>(null);
const checkDuplicates = debounce(async (phone: string) => {
  if (!auth.organizationId || !looksLikePhone(phone)) return (duplicates.value = null);
  try {
    const res = await leadService.findDuplicates(auth.organizationId, phone, props.lead?.id);
    duplicates.value = res.total ? res : null;
  } catch {
    duplicates.value = null;
  }
}, 500);
watch(() => values.phone, (phone) => (phone && phone !== props.lead?.phone ? checkDuplicates(phone) : (duplicates.value = null)));

/* ---------- save ---------- */
const error = ref("");
// set after the server answered DUPLICATE_LEAD_WARNING; the user confirms to retry with allowDuplicate
const confirmDuplicate = ref(false);

const invalidate = () => ["leads", "pipeline", "dashboard", "tasks"].forEach((k) => queryClient.invalidateQueries({ queryKey: [k] }));

const save = async (v: ReturnType<typeof initial>, allowDuplicate: boolean) => {
  error.value = "";
  const orgId = auth.organizationId!;
  const input = toLeadInput(v);
  try {
    if (isEdit.value) {
      // stage and assignee change only through move_lead_stage / assign_lead
      const { stage_id: _stage, assigned_to: _assignee, ...fields } = input;
      const lead = await leadService.update(props.lead!.id, fields);
      toast.success(t("messages.saved"));
      invalidate();
      emit("saved", lead);
      return;
    }

    if (!canAssign.value) input.assigned_to = v.assign_to_me ? auth.userId : null;
    const { lead } = await leadService.create(orgId, input, allowDuplicate);
    confirmDuplicate.value = false;

    // next_follow_up_at is derived from open tasks, so a first follow-up is created as a task
    if (v.follow_up_at) {
      try {
        await taskService.create(orgId, {
          lead_id: lead.id,
          assigned_to: lead.assigned_to ?? auth.userId!,
          title: t("tasks.defaultFollowUpTitle"),
          type: "follow_up",
          priority: "medium",
          due_at: new Date(v.follow_up_at).toISOString(),
        });
      } catch (e) {
        toast.warn(`${t("leads.followUpNotCreated")} ${message(e)}`);
      }
    }
    toast.success(t("leads.created"));
    invalidate();
    emit("saved", lead);
  } catch (e) {
    if (isDuplicateWarning(e)) {
      duplicates.value = (e as AppError).detailsJson<DuplicateReport>();
      confirmDuplicate.value = true;
      return;
    }
    const err = e as AppError;
    if (err?.code === "VALIDATION_ERROR" && err.hint?.toLowerCase().includes("phone")) setFieldError("phone", message(e));
    error.value = message(e);
  }
};

const onAssignToMe = (e: Event) => setFieldValue("assign_to_me", (e.target as HTMLInputElement).checked);

const onSubmit = handleSubmit((v) => save(v as any, false));
const saveAnyway = handleSubmit((v) => save(v as any, true));
</script>

<template>
  <form novalidate class="flex flex-col" @submit.prevent="onSubmit">
    <fieldset class="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
      <legend class="text-sm font-semibold text-heading mb-3">{{ t("leads.sections.contact") }}</legend>
      <div class="sm:col-span-2">
        <FormField name="full_name" :label="t('fields.fullName')" autocomplete="off" required />
      </div>
      <FormField name="phone" type="tel" :label="t('fields.phone')" inputmode="tel" dir="ltr" :placeholder="t('leads.phonePlaceholder')" required />
      <FormField name="email" type="email" :label="t('fields.email')" inputmode="email" dir="ltr" />
    </fieldset>

    <div v-if="duplicates" class="mb-4 rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm" role="status">
      <p class="font-semibold text-[#92400E] flex items-center gap-2">
        <Icon icon="lucide:triangle-alert" class="w-4 h-4" aria-hidden="true" />
        {{ t("leads.duplicates.title", { count: duplicates.total }) }}
      </p>
      <p class="text-xs text-[#92400E] mt-1">{{ t("leads.duplicates.hint") }}</p>
      <ul v-if="duplicates.leads.length" class="mt-2 flex flex-col gap-1">
        <li v-for="d in duplicates.leads" :key="d.id" class="flex items-center justify-between gap-2">
          <span class="min-w-0 truncate text-heading" dir="auto">{{ d.full_name }}
            <span class="text-xs text-neural-300">· {{ memberName(d.assigned_to) }} · {{ formatDate(d.created_at, "date") }}</span>
          </span>
          <button type="button" class="text-xs font-medium text-primary-700 shrink-0 hover:underline" @click="emit('open', d.id)">{{ t("buttons.open") }}</button>
        </li>
      </ul>
      <p v-if="duplicates.total > duplicates.leads.length" class="text-xs text-[#92400E] mt-1">
        {{ t("leads.duplicates.hidden", { count: duplicates.total - duplicates.leads.length }) }}
      </p>
      <button v-if="confirmDuplicate" type="button" class="mt-3 h-9 px-3 rounded-lg border border-[#92400E]/40 text-xs font-medium text-[#92400E] hover:bg-warning/20 disabled:opacity-50" :disabled="isSubmitting" @click="saveAnyway">
        {{ t("leads.duplicates.createAnyway") }}
      </button>
    </div>

    <fieldset class="grid grid-cols-1 sm:grid-cols-2 gap-x-4 border-t border-line pt-4">
      <legend class="text-sm font-semibold text-heading mb-3 pt-4">{{ t("leads.sections.requirements") }}</legend>
      <FormField name="purpose" type="select" :label="t('fields.purpose')" :options="purposeOptions" :empty-option="t('fields.notSpecified')" />
      <FormField name="property_type" type="select" :label="t('fields.propertyType')" :options="propertyTypeOptions" :empty-option="t('fields.notSpecified')" />
      <div class="sm:col-span-2">
        <TagsField name="preferred_locations" :label="t('fields.preferredAreas')" :placeholder="t('leads.areasPlaceholder')" :hint="t('leads.areasHint')" />
      </div>
      <FormField name="budget_min" type="number" :label="t('fields.budgetMin')" inputmode="numeric" min="0" step="10000" dir="ltr" />
      <FormField name="budget_max" type="number" :label="t('fields.budgetMax')" inputmode="numeric" min="0" step="10000" dir="ltr" />
      <FormField name="bedrooms" type="number" :label="t('fields.bedrooms')" inputmode="numeric" min="0" max="50" step="1" dir="ltr" />
      <FormField name="expected_delivery_date" type="date" :label="t('fields.expectedDelivery')" />
      <div class="sm:col-span-2">
        <FormField name="description" type="textarea" :label="t('fields.requirements')" :placeholder="t('leads.requirementsPlaceholder')" :rows="3" />
      </div>
    </fieldset>

    <fieldset class="grid grid-cols-1 sm:grid-cols-2 gap-x-4 border-t border-line pt-4">
      <legend class="text-sm font-semibold text-heading mb-3 pt-4">{{ t("leads.sections.pipeline") }}</legend>
      <FormField name="source_id" type="select" :label="t('fields.source')" :options="sourceOptions" :empty-option="t('fields.notSpecified')" />
      <FormField v-if="!isEdit" name="stage_id" type="select" :label="t('fields.stage')" :options="stageOptions" :empty-option="t('leads.defaultStage')" />
      <FormField v-if="!isEdit && canAssign" name="assigned_to" type="select" :label="t('fields.assignedAgent')" :options="memberOptions" :empty-option="t('leads.unassigned')" />
      <label v-if="!isEdit && !canAssign" class="flex items-center gap-2 text-sm text-heading mb-4 sm:mt-7">
        <input type="checkbox" class="w-4 h-4 accent-primary-700" :checked="values.assign_to_me" @change="onAssignToMe" />
        {{ t("leads.assignToMe") }}
      </label>
      <FormField v-if="!isEdit" name="follow_up_at" type="datetime-local" :label="t('fields.nextFollowUp')" :hint="t('leads.followUpHint')" />
    </fieldset>

    <p v-if="error" class="mb-4 rounded-lg bg-danger/10 text-[#B91C1C] text-sm px-3 py-2" role="alert">{{ error }}</p>

    <div class="flex justify-end gap-3 pt-4 border-t border-line sticky bottom-0 bg-white">
      <button type="button" class="details-btn-light" :disabled="isSubmitting" @click="emit('close')">{{ t("buttons.cancel") }}</button>
      <MainButton type="submit" :text="isEdit ? 'buttons.save' : 'leads.create'" :loading="isSubmitting" />
    </div>
  </form>
</template>
