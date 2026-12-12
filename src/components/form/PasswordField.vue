<script setup lang="ts">
import { ref, useId } from "vue";
import { useField } from "vee-validate";
import { Icon } from "@iconify/vue";

const props = withDefaults(
    defineProps<{ name: string; label: string; autocomplete?: "current-password" | "new-password"; hint?: string }>(),
    { autocomplete: "current-password", hint: "" }
);

const id = useId();
const visible = ref(false);
const { value, errorMessage, handleBlur, handleChange } = useField<string>(() => props.name);
</script>

<template>
  <div class="mb-4">
    <label :for="id" class="field-label">{{ label }}<span class="text-danger ms-0.5" aria-hidden="true">*</span></label>
    <div class="relative">
      <input
          :id="id"
          :name="name"
          :type="visible ? 'text' : 'password'"
          :value="value ?? ''"
          :autocomplete="autocomplete"
          required
          dir="ltr"
          :aria-invalid="!!errorMessage"
          :aria-describedby="errorMessage ? `${id}-error` : hint ? `${id}-hint` : undefined"
          class="field-control !pe-11"
          :class="{ '!border-danger': errorMessage }"
          @input="handleChange(($event.target as HTMLInputElement).value, !!errorMessage)"
          @blur="handleBlur"
      />
      <button
          type="button"
          class="absolute inset-y-0 end-0 w-10 flex items-center justify-center text-neural-300 hover:text-heading"
          :aria-label="visible ? $t('auth.hidePassword') : $t('auth.showPassword')"
          :aria-pressed="visible"
          @click="visible = !visible"
      >
        <Icon :icon="visible ? 'lucide:eye-off' : 'lucide:eye'" class="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
    <p v-if="hint && !errorMessage" :id="`${id}-hint`" class="mt-1 text-xs text-neural-300">{{ hint }}</p>
    <p v-if="errorMessage" :id="`${id}-error`" class="mt-1 text-xs text-danger" role="alert">{{ errorMessage }}</p>
  </div>
</template>
