<script setup lang="ts">
import { computed } from "vue";
import { Icon } from "@iconify/vue";
import { formatNumber } from "@/utils";

const props = withDefaults(defineProps<{ total: number; pageSizes?: number[] }>(), { pageSizes: () => [20, 50, 100] });
const page = defineModel<number>("page", { required: true });
const pageSize = defineModel<number>("pageSize", { required: true });

const lastPage = computed(() => Math.max(1, Math.ceil(props.total / pageSize.value)));
const from = computed(() => (props.total ? (page.value - 1) * pageSize.value + 1 : 0));
const to = computed(() => Math.min(props.total, page.value * pageSize.value));
</script>

<template>
  <div class="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4">
    <p class="text-sm text-neural-300" aria-live="polite">
      {{ $t("pagination.range", { from: formatNumber(from), to: formatNumber(to), total: formatNumber(total) }) }}
    </p>
    <div class="flex items-center gap-2">
      <label class="flex items-center gap-2 text-sm text-neural-300">
        <span>{{ $t("pagination.perPage") }}</span>
        <select :value="pageSize" class="h-9 rounded-lg border border-line bg-white px-2 text-sm text-black" @change="pageSize = Number(($event.target as HTMLSelectElement).value); page = 1">
          <option v-for="s in pageSizes" :key="s" :value="s">{{ s }}</option>
        </select>
      </label>
      <button type="button" class="w-9 h-9 rounded-lg border border-line bg-white flex items-center justify-center disabled:opacity-40" :disabled="page <= 1" :aria-label="$t('pagination.previous')" @click="page--">
        <Icon icon="lucide:chevron-left" class="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
      </button>
      <span class="text-sm text-heading tabular-nums min-w-[4rem] text-center">{{ page }} / {{ lastPage }}</span>
      <button type="button" class="w-9 h-9 rounded-lg border border-line bg-white flex items-center justify-center disabled:opacity-40" :disabled="page >= lastPage" :aria-label="$t('pagination.next')" @click="page++">
        <Icon icon="lucide:chevron-right" class="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
      </button>
    </div>
  </div>
</template>
