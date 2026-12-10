<script setup lang="ts">
import { computed } from "vue";
import { Icon } from "@iconify/vue";
import { useErrorMessage } from "@/composables/useErrorMessage";

// One component for the empty / error / permission-denied states every page needs.
const props = withDefaults(
    defineProps<{
      kind: "empty" | "error" | "forbidden" | "offline";
      title?: string;
      message?: string;
      error?: unknown;
      icon?: string;
      compact?: boolean;
    }>(),
    { title: "", message: "", error: undefined, icon: "", compact: false }
);
const emit = defineEmits<{ (e: "retry"): void }>();

const { message: errorMessage } = useErrorMessage();

const ICONS = { empty: "lucide:inbox", error: "lucide:circle-alert", forbidden: "lucide:lock", offline: "lucide:wifi-off" } as const;
const text = computed(() => props.message || (props.kind === "error" && props.error ? errorMessage(props.error) : ""));
</script>

<template>
  <div
      class="flex flex-col items-center justify-center text-center gap-3"
      :class="compact ? 'py-6' : 'py-14'"
      :role="kind === 'error' ? 'alert' : 'status'"
  >
    <span class="flex items-center justify-center rounded-full" :class="[compact ? 'w-10 h-10' : 'w-14 h-14', kind === 'error' ? 'bg-danger/10 text-danger' : 'bg-gray-200 text-neural-300']">
      <Icon :icon="icon || ICONS[kind]" :class="compact ? 'w-5 h-5' : 'w-7 h-7'" aria-hidden="true" />
    </span>
    <p v-if="title || kind !== 'empty'" class="text-sm font-semibold text-heading">
      {{ title || $t(`states.${kind}.title`) }}
    </p>
    <p v-if="text || kind !== 'empty'" class="text-sm text-neural-300 max-w-md">{{ text || $t(`states.${kind}.message`) }}</p>
    <div class="flex flex-wrap items-center justify-center gap-2">
      <button v-if="kind === 'error' || kind === 'offline'" type="button" class="details-btn-outline !h-9" @click="emit('retry')">
        {{ $t("buttons.retry") }}
      </button>
      <slot />
    </div>
  </div>
</template>
