<script setup lang="ts">
// Smart Lead CRM mark: a house outline with a rising follow-up line. `mark` = icon only.
withDefaults(defineProps<{ variant?: "full" | "mark"; imgClass?: string; inverted?: boolean }>(), {
  variant: "full",
  imgClass: "h-9",
  inverted: false,
});
</script>

<template>
  <span class="inline-flex items-center gap-2 select-none" :class="imgClass">
    <svg viewBox="0 0 40 40" class="h-full w-auto shrink-0" aria-hidden="true">
      <rect width="40" height="40" rx="10" fill="#2563EB" />
      <path d="M10 19.5 20 11l10 8.5V29a1 1 0 0 1-1 1H11a1 1 0 0 1-1-1z" fill="none" stroke="#fff" stroke-width="2.4" stroke-linejoin="round" />
      <path d="M14.5 25.5l3.5-3.5 3 2.5 4.5-5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
    <span v-if="variant === 'full'" class="font-bold text-lg leading-none whitespace-nowrap" :class="inverted ? 'text-[#fff]' : 'text-heading'">
      {{ $t("app.name") }}
    </span>
    <span v-else class="sr-only">{{ $t("app.name") }}</span>
  </span>
</template>
