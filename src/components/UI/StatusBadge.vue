<script setup lang="ts">
import { computed } from "vue";

// A text label with a colored dot: status is never communicated by color alone.
type Tone = "success" | "danger" | "warn" | "info" | "neutral";

const TONES: Record<Tone, string> = {
  success: "bg-success/10 text-[#15803D]",
  danger: "bg-danger/10 text-[#B91C1C]",
  warn: "bg-warning/15 text-[#B45309]",
  info: "bg-primary-50 text-primary-600",
  neutral: "bg-gray-200 text-neural-400",
};
const DOTS: Record<Tone, string> = {
  success: "bg-success",
  danger: "bg-danger",
  warn: "bg-warning",
  info: "bg-primary-700",
  neutral: "bg-neural-200",
};

// Default tone per known value; pass `tone` to override
const DEFAULT_TONES: Record<string, Tone> = {
  active: "success", accepted: "success", completed: "success", won: "success", trial: "info",
  pending: "warn", invited: "info", in_progress: "info", past_due: "warn", medium: "warn",
  deactivated: "neutral", revoked: "neutral", low: "neutral", archived: "neutral",
  expired: "danger", cancelled: "danger", lost: "danger", high: "danger", overdue: "danger",
};

const props = withDefaults(defineProps<{ value?: string | null; label: string; tone?: Tone }>(), { value: "", tone: undefined });

const resolved = computed<Tone>(() => props.tone ?? DEFAULT_TONES[props.value ?? ""] ?? "neutral");
</script>

<template>
  <span class="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium leading-none whitespace-nowrap" :class="TONES[resolved]">
    <span class="w-1.5 h-1.5 rounded-full shrink-0" :class="DOTS[resolved]" aria-hidden="true" />
    {{ label }}
  </span>
</template>
