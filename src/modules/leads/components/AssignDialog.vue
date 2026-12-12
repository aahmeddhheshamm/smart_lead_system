<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useQueryClient } from "@tanstack/vue-query";
import { toast } from "vue3-toastify";
import MainButton from "@/components/buttons/MainButton.vue";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useErrorMessage } from "@/composables/useErrorMessage";
import { useMembers } from "@/composables/useLookups";
import { leadService } from "@/services/api";
import type { Lead } from "@/types/domain";

// Assign / reassign / unassign (owner & manager). Only active members are offered: deactivated
// members can never receive new leads. Open tasks follow the lead to the new assignee (backend B6).
const props = defineProps<{ lead: Pick<Lead, "id" | "full_name" | "assigned_to"> | null }>();
const emit = defineEmits<{ (e: "done", lead: Lead): void }>();
const visible = defineModel<boolean>("visible", { default: false });

const { t } = useLocaleSettings();
const { message } = useErrorMessage();
const queryClient = useQueryClient();
const { memberOptions } = useMembers();

const selected = ref<string>("");
const saving = ref(false);
const error = ref("");

watch(visible, (open) => {
  if (open) {
    selected.value = props.lead?.assigned_to ?? "";
    error.value = "";
  }
});

const changed = computed(() => (selected.value || null) !== (props.lead?.assigned_to ?? null));

const save = async () => {
  if (!props.lead || !changed.value) return;
  saving.value = true;
  error.value = "";
  try {
    const lead = await leadService.assign(props.lead.id, selected.value || null);
    toast.success(selected.value ? t("leads.assigned") : t("leads.unassignedDone"));
    ["leads", "pipeline", "tasks", "dashboard", "activities"].forEach((k) => queryClient.invalidateQueries({ queryKey: [k] }));
    visible.value = false;
    emit("done", lead);
  } catch (e) {
    error.value = message(e);
  } finally {
    saving.value = false;
  }
};
</script>

<template>
  <Dialog v-model:visible="visible" modal :header="t('leads.assignTitle')" :style="{ width: '28rem' }" :breakpoints="{ '575px': '92vw' }" class="custom-dialog">
    <div class="flex flex-col gap-4 pt-2">
      <p class="text-sm text-neural-300" dir="auto">{{ lead?.full_name }}</p>
      <div>
        <label for="assign-select" class="field-label">{{ t("fields.assignedAgent") }}</label>
        <select id="assign-select" v-model="selected" class="field-control">
          <option value="">{{ t("leads.unassigned") }}</option>
          <option v-for="m in memberOptions" :key="m.id" :value="m.id">{{ m.name }} · {{ t(`roles.${m.role}`) }}</option>
        </select>
        <p class="mt-1 text-xs text-neural-300">{{ t("leads.assignHint") }}</p>
      </div>
      <p v-if="error" class="text-sm text-danger" role="alert">{{ error }}</p>
      <div class="flex justify-end gap-3">
        <button type="button" class="details-btn-light" :disabled="saving" @click="visible = false">{{ t("buttons.cancel") }}</button>
        <MainButton text="buttons.save" :loading="saving" :disabled="!changed" @action="save" />
      </div>
    </div>
  </Dialog>
</template>
