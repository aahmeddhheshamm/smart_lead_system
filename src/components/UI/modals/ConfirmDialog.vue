<script setup lang="ts">
import { ref } from "vue";
import MainButton from "@/components/buttons/MainButton.vue";
import { useErrorMessage } from "@/composables/useErrorMessage";

// Confirms a destructive or important action, then runs `action` (an async function).
// The dialog stays open with the error shown if the action fails.
const props = withDefaults(
    defineProps<{
      title: string;
      message?: string;
      confirmText?: string;
      danger?: boolean;
      confirmDisabled?: boolean;
      action: () => Promise<unknown>;
    }>(),
    { message: "", confirmText: "buttons.confirm", danger: false, confirmDisabled: false }
);
const emit = defineEmits<{ (e: "done", result: unknown): void }>();
const visible = defineModel<boolean>("visible", { default: false });

const { message: errorMessage } = useErrorMessage();
const pending = ref(false);
const error = ref("");

const run = async () => {
  if (pending.value) return;
  pending.value = true;
  error.value = "";
  try {
    const result = await props.action();
    visible.value = false;
    emit("done", result);
  } catch (e) {
    error.value = errorMessage(e);
  } finally {
    pending.value = false;
  }
};
</script>

<template>
  <Dialog
      v-model:visible="visible"
      modal
      :header="title"
      :closable="!pending"
      :style="{ width: '30rem' }"
      :breakpoints="{ '575px': '92vw' }"
      class="custom-dialog"
      @show="error = ''"
  >
    <div class="flex flex-col gap-4 pt-2">
      <p v-if="message" class="text-sm text-neural-400 whitespace-pre-line">{{ message }}</p>
      <slot />
      <p v-if="error" class="text-sm text-danger" role="alert">{{ error }}</p>
      <div class="flex justify-end gap-3 pt-2">
        <button type="button" class="details-btn-light" :disabled="pending" @click="visible = false">{{ $t("buttons.cancel") }}</button>
        <MainButton
            :text="confirmText"
            :loading="pending"
            :disabled="confirmDisabled"
            :class="danger ? '!bg-danger !border-danger hover:!bg-errors-200' : ''"
            @action="run"
        />
      </div>
    </div>
  </Dialog>
</template>
