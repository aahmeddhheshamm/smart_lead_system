<script setup lang="ts">
import { computed, ref, useId } from "vue";
import { useField } from "vee-validate";

// Free-text list (Enter or comma to add, Backspace to remove). Values are kept exactly as typed:
// no lowercasing or translation of user content.
const props = withDefaults(
    defineProps<{ name: string; label: string; placeholder?: string; hint?: string; max?: number; maxLength?: number }>(),
    { placeholder: "", hint: "", max: 20, maxLength: 100 }
);

const id = useId();
const { value, errorMessage, setValue } = useField<string[]>(() => props.name, undefined, { initialValue: [] });
const draft = ref("");
const items = computed(() => value.value ?? []);

const add = (raw: string) => {
  const item = raw.replace(/[,،]+$/, "").trim();
  draft.value = "";
  if (!item || item.length > props.maxLength || items.value.length >= props.max) return;
  if (items.value.some((x) => x.toLocaleLowerCase() === item.toLocaleLowerCase())) return;
  setValue([...items.value, item]);
};
const remove = (item: string) => setValue(items.value.filter((x) => x !== item));
const onKey = (e: KeyboardEvent) => {
  // "،" is the Arabic comma
  if (e.key === "Enter" || e.key === "," || e.key === "،") {
    e.preventDefault();
    add(draft.value);
  } else if (e.key === "Backspace" && !draft.value && items.value.length) {
    remove(items.value[items.value.length - 1]!);
  }
};
</script>

<template>
  <div class="mb-4">
    <label :for="id" class="field-label">{{ label }}</label>
    <div
        class="min-h-10 w-full rounded-lg border bg-white px-2 py-1.5 flex flex-wrap items-center gap-1.5 focus-within:border-primary-700 focus-within:ring-2 focus-within:ring-primary-100"
        :class="errorMessage ? 'border-danger' : 'border-line'"
    >
      <span v-for="item in items" :key="item" class="inline-flex items-center gap-1 rounded-md bg-primary-50 text-primary-700 text-xs px-2 py-1" dir="auto">
        {{ item }}
        <button type="button" class="leading-none hover:text-danger" :aria-label="$t('buttons.removeItem', { item })" @click="remove(item)">×</button>
      </span>
      <input
          :id="id"
          v-model="draft"
          dir="auto"
          class="flex-1 min-w-[8rem] border-0 bg-transparent p-0 text-sm text-black focus:outline-none focus:ring-0"
          :placeholder="items.length ? '' : placeholder"
          :aria-describedby="`${id}-hint`"
          :disabled="items.length >= max"
          @keydown="onKey"
          @blur="draft && add(draft)"
      />
    </div>
    <p :id="`${id}-hint`" class="mt-1 text-xs text-neural-300">{{ hint }}</p>
    <p v-if="errorMessage" class="mt-1 text-xs text-danger" role="alert">{{ errorMessage }}</p>
  </div>
</template>
