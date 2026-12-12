<script setup lang="ts">
import { computed } from "vue";
import { useStages } from "@/composables/useLookups";
import { stageColor } from "@/constants/options";

// Stage name (translated by key for default stages) with its accent dot
const props = defineProps<{ stageId: string | null | undefined }>();
const { byId, stageName } = useStages();
const stage = computed(() => (props.stageId ? byId.value.get(props.stageId) : undefined));
</script>

<template>
  <span class="inline-flex items-center gap-1.5 text-sm text-neural-400 whitespace-nowrap">
    <span class="w-2 h-2 rounded-full shrink-0" :style="{ backgroundColor: stageColor(stage) }" aria-hidden="true" />
    {{ stageName(stage) }}
  </span>
</template>
