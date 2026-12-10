<script setup lang="ts">
withDefaults(defineProps<{ rows?: number; height?: string }>(), { rows: 5, height: "h-12" });
</script>

<template>
  <div class="flex flex-col gap-2" aria-busy="true" :aria-label="$t('states.loading')">
    <div v-for="i in rows" :key="i" class="rounded-lg bg-gray-200 animate-pulse" :class="height" />
    <span class="sr-only">{{ $t("states.loading") }}</span>
  </div>
</template>
