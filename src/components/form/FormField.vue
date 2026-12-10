<script setup lang="ts">
import { computed, useId } from "vue";
import { useField } from "vee-validate";

// One accessible field for vee-validate forms: a real <label for>, aria-invalid and
// aria-describedby on errors, native controls (good on mobile, RTL-aware, no placeholder-as-label).
type Option = { id: string | number; name: string };

const props = withDefaults(
    defineProps<{
      name: string;
      label: string;
      type?: "text" | "email" | "tel" | "number" | "date" | "datetime-local" | "textarea" | "select" | "url";
      placeholder?: string;
      hint?: string;
      required?: boolean;
      disabled?: boolean;
      options?: Option[];
      // label of the empty <option> for optional selects
      emptyOption?: string | null;
      rows?: number;
      min?: number | string;
      max?: number | string;
      step?: number | string;
      inputmode?: "text" | "numeric" | "decimal" | "tel" | "email" | "search";
      autocomplete?: string;
      // text direction for values that are always LTR (phone, e-mail, amounts)
      dir?: "ltr" | "rtl" | "auto";
    }>(),
    {
      type: "text",
      placeholder: "",
      hint: "",
      required: false,
      disabled: false,
      options: () => [],
      emptyOption: null,
      rows: 3,
      min: undefined,
      max: undefined,
      step: undefined,
      inputmode: undefined,
      autocomplete: "off",
      dir: "auto",
    }
);

const id = useId();
const { value, errorMessage, handleBlur, handleChange } = useField<any>(() => props.name);

const describedBy = computed(() => [errorMessage.value ? `${id}-error` : "", props.hint ? `${id}-hint` : ""].filter(Boolean).join(" ") || undefined);

// number inputs hand back strings; keep '' as null so optional numbers stay empty
const onInput = (e: Event) => {
  const raw = (e.target as HTMLInputElement).value;
  handleChange(props.type === "number" ? (raw === "" ? null : Number(raw)) : raw, !!errorMessage.value);
};
</script>

<template>
  <div class="mb-4">
    <label :for="id" class="field-label">
      {{ label }}<span v-if="required" class="text-danger ms-0.5" aria-hidden="true">*</span>
    </label>

    <textarea
        v-if="type === 'textarea'"
        :id="id"
        :name="name"
        :value="value ?? ''"
        :rows="rows"
        :placeholder="placeholder"
        :disabled="disabled"
        :required="required"
        :aria-invalid="!!errorMessage"
        :aria-describedby="describedBy"
        dir="auto"
        class="field-control resize-y"
        :class="{ '!border-danger': errorMessage }"
        @input="onInput"
        @blur="handleBlur"
    />

    <select
        v-else-if="type === 'select'"
        :id="id"
        :name="name"
        :value="value ?? ''"
        :disabled="disabled"
        :required="required"
        :aria-invalid="!!errorMessage"
        :aria-describedby="describedBy"
        class="field-control"
        :class="{ '!border-danger': errorMessage }"
        @change="handleChange(($event.target as HTMLSelectElement).value || null)"
        @blur="handleBlur"
    >
      <option v-if="emptyOption !== null" value="">{{ emptyOption }}</option>
      <option v-for="o in options" :key="o.id" :value="o.id">{{ o.name }}</option>
    </select>

    <input
        v-else
        :id="id"
        :name="name"
        :type="type"
        :value="value ?? ''"
        :placeholder="placeholder"
        :disabled="disabled"
        :required="required"
        :min="min"
        :max="max"
        :step="step"
        :inputmode="inputmode"
        :autocomplete="autocomplete"
        :dir="dir"
        :aria-invalid="!!errorMessage"
        :aria-describedby="describedBy"
        class="field-control"
        :class="{ '!border-danger': errorMessage }"
        @input="onInput"
        @blur="handleBlur"
    />

    <p v-if="hint && !errorMessage" :id="`${id}-hint`" class="mt-1 text-xs text-neural-300">{{ hint }}</p>
    <p v-if="errorMessage" :id="`${id}-error`" class="mt-1 text-xs text-danger" role="alert">{{ errorMessage }}</p>
  </div>
</template>
