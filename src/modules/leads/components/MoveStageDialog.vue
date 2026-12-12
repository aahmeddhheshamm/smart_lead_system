<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useQueryClient } from "@tanstack/vue-query";
import { toast } from "vue3-toastify";
import MainButton from "@/components/buttons/MainButton.vue";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useErrorMessage } from "@/composables/useErrorMessage";
import { useOptions, useStages } from "@/composables/useLookups";
import { stageColor } from "@/constants/options";
import { leadService } from "@/services/api";
import { LOST_REASONS, type Lead, type LostReason } from "@/types/domain";

// Stage change with the backend rules: Lost requires a reason; Won may record a deal value.
// It is also the keyboard-accessible alternative to drag-and-drop on the board.
const props = withDefaults(defineProps<{ lead: Pick<Lead, "id" | "full_name" | "stage_id" | "deal_value"> | null; presetStageId?: string | null }>(), {
  presetStageId: null,
});
const emit = defineEmits<{ (e: "moved", lead: Lead): void; (e: "cancel"): void }>();
const visible = defineModel<boolean>("visible", { default: false });

const { t } = useLocaleSettings();
const { message } = useErrorMessage();
const queryClient = useQueryClient();
const { stages, stageName } = useStages();
const reasonOptions = useOptions("lostReasons", LOST_REASONS);

const stageId = ref<string>("");
const lostReason = ref<LostReason | "">("");
const lostNote = ref("");
const dealValue = ref<number | null>(null);
const saving = ref(false);
const error = ref("");
let done = false;

watch(visible, (open) => {
  if (open) {
    done = false;
    stageId.value = props.presetStageId ?? "";
    lostReason.value = "";
    lostNote.value = "";
    dealValue.value = props.lead?.deal_value ?? null;
    error.value = "";
  } else if (!done) emit("cancel");
});

const target = computed(() => stages.value.find((s) => s.id === stageId.value));
const canSave = computed(
    () => !!target.value && target.value.id !== props.lead?.stage_id && (!target.value.is_lost || !!lostReason.value) && (dealValue.value == null || dealValue.value >= 0)
);

const save = async () => {
  if (!props.lead || !target.value || !canSave.value) return;
  saving.value = true;
  error.value = "";
  try {
    const { lead } = await leadService.moveStage(props.lead.id, target.value.id, {
      lostReason: target.value.is_lost ? (lostReason.value as LostReason) : null,
      lostNote: target.value.is_lost ? lostNote.value : null,
      dealValue: target.value.is_won ? dealValue.value : null,
    });
    toast.success(t("leads.movedTo", { stage: stageName(target.value) }));
    ["leads", "pipeline", "dashboard", "activities"].forEach((k) => queryClient.invalidateQueries({ queryKey: [k] }));
    done = true;
    visible.value = false;
    emit("moved", lead);
  } catch (e) {
    error.value = message(e);
  } finally {
    saving.value = false;
  }
};
</script>

<template>
  <Dialog v-model:visible="visible" modal :header="t('leads.changeStage')" :style="{ width: '32rem' }" :breakpoints="{ '575px': '94vw' }" class="custom-dialog">
    <form class="flex flex-col gap-4 pt-2" @submit.prevent="save">
      <p class="text-sm text-neural-300" dir="auto">{{ lead?.full_name }}</p>
      <fieldset>
        <legend class="field-label">{{ t("fields.stage") }}</legend>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <label
              v-for="s in stages"
              :key="s.id"
              class="flex items-center gap-2 px-3 h-10 rounded-lg border text-sm cursor-pointer has-[:disabled]:opacity-40 has-[:disabled]:cursor-not-allowed"
              :class="stageId === s.id ? 'border-primary-700 bg-primary-50 text-primary-700 font-semibold' : 'border-line text-neural-400 hover:bg-gray-200'"
          >
            <input v-model="stageId" type="radio" name="stage" :value="s.id" class="sr-only" :disabled="s.id === lead?.stage_id" />
            <span class="w-2.5 h-2.5 rounded-full shrink-0" :style="{ backgroundColor: stageColor(s) }" aria-hidden="true" />
            <span class="truncate">{{ stageName(s) }}</span>
            <span v-if="s.id === lead?.stage_id" class="ms-auto text-xs">{{ t("leads.current") }}</span>
          </label>
        </div>
      </fieldset>

      <template v-if="target?.is_lost">
        <div>
          <label for="lost-reason" class="field-label">{{ t("fields.lostReason") }}<span class="text-danger" aria-hidden="true">*</span></label>
          <select id="lost-reason" v-model="lostReason" class="field-control" required>
            <option value="" disabled>{{ t("fields.select") }}</option>
            <option v-for="r in reasonOptions" :key="r.id" :value="r.id">{{ r.name }}</option>
          </select>
        </div>
        <div>
          <label for="lost-note" class="field-label">{{ t("fields.lostNote") }}</label>
          <textarea id="lost-note" v-model="lostNote" rows="2" maxlength="1000" dir="auto" class="field-control" />
        </div>
      </template>

      <div v-if="target?.is_won">
        <label for="deal-value" class="field-label">{{ t("fields.dealValue") }}</label>
        <input id="deal-value" v-model.number="dealValue" type="number" min="0" step="10000" inputmode="numeric" dir="ltr" class="field-control" />
        <p class="mt-1 text-xs text-neural-300">{{ t("leads.dealValueHint") }}</p>
      </div>

      <p v-if="target && (target.is_won || target.is_lost)" class="text-xs text-neural-300">{{ t("leads.closingHint") }}</p>
      <p v-if="error" class="text-sm text-danger" role="alert">{{ error }}</p>

      <div class="flex justify-end gap-3 pt-2 border-t border-line">
        <button type="button" class="details-btn-light" :disabled="saving" @click="visible = false">{{ t("buttons.cancel") }}</button>
        <MainButton type="submit" text="buttons.move" :loading="saving" :disabled="!canSave" />
      </div>
    </form>
  </Dialog>
</template>
