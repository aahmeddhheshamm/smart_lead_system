<script setup lang="ts" generic="T extends { id: string; name: string; key: string | null; sort_order: number; is_active: boolean }">
import { ref } from "vue";
import { Icon } from "@iconify/vue";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useErrorMessage } from "@/composables/useErrorMessage";

// Ordered list of named rows (pipeline stages, lead sources): rename inline, move up/down,
// activate/deactivate. Rows are never deleted: leads keep pointing at them.
const props = defineProps<{
  items: T[];
  displayName: (item: T) => string;
  update: (id: string, patch: { name?: string; sort_order?: number; is_active?: boolean }) => Promise<unknown>;
  editable: boolean;
}>();
const emit = defineEmits<{ (e: "changed"): void }>();

const { t } = useLocaleSettings();
const { notify } = useErrorMessage();

const editingId = ref<string | null>(null);
const draftName = ref("");
const busy = ref(false);

const startRename = (item: T) => {
  editingId.value = item.id;
  draftName.value = props.displayName(item);
};

const run = async (fn: () => Promise<unknown>) => {
  if (busy.value) return;
  busy.value = true;
  try {
    await fn();
    emit("changed");
  } catch (e) {
    notify(e);
  } finally {
    busy.value = false;
  }
};

const saveRename = (item: T) => {
  const name = draftName.value.trim();
  if (!name || name.length > 80 || name === props.displayName(item)) {
    editingId.value = null;
    return;
  }
  run(async () => {
    await props.update(item.id, { name });
    editingId.value = null;
  });
};

// Swap sort_order with the neighbour (two updates; sort_order is not unique so order stays valid)
const move = (index: number, dir: -1 | 1) => {
  const a = props.items[index];
  const b = props.items[index + dir];
  if (!a || !b) return;
  const aOrder = a.sort_order === b.sort_order ? b.sort_order + dir : b.sort_order;
  run(async () => {
    await props.update(a.id, { sort_order: aOrder });
    await props.update(b.id, { sort_order: a.sort_order });
  });
};

const toggle = (item: T) => run(() => props.update(item.id, { is_active: !item.is_active }));
</script>

<template>
  <ol class="divide-y divide-line border border-line rounded-lg" :aria-busy="busy">
    <li v-for="(item, index) in items" :key="item.id" class="flex flex-wrap items-center gap-3 px-3 py-2.5" :class="{ 'bg-gray-200/40': !item.is_active }">
      <div v-if="editable" class="flex flex-col">
        <button type="button" class="p-0.5 rounded hover:bg-gray-200 disabled:opacity-30" :disabled="busy || index === 0" :aria-label="t('settings.moveUp', { name: displayName(item) })" @click="move(index, -1)">
          <Icon class="w-4 h-4 shrink-0" icon="lucide:chevron-up" aria-hidden="true" />
        </button>
        <button type="button" class="p-0.5 rounded hover:bg-gray-200 disabled:opacity-30" :disabled="busy || index === items.length - 1" :aria-label="t('settings.moveDown', { name: displayName(item) })" @click="move(index, 1)">
          <Icon class="w-4 h-4 shrink-0" icon="lucide:chevron-down" aria-hidden="true" />
        </button>
      </div>

      <div class="min-w-0 flex-1">
        <form v-if="editingId === item.id" class="flex gap-2" @submit.prevent="saveRename(item)">
          <input v-model="draftName" class="field-control" maxlength="80" :aria-label="t('fields.name')" autofocus @keydown.esc="editingId = null" />
          <button type="submit" class="details-btn-light" :disabled="busy">{{ t("buttons.save") }}</button>
          <button type="button" class="details-btn-light" @click="editingId = null">{{ t("buttons.cancel") }}</button>
        </form>
        <div v-else class="flex items-center gap-2">
          <slot name="prefix" :item="item" />
          <span class="font-medium truncate" :class="{ 'text-neural-400': !item.is_active }">{{ displayName(item) }}</span>
          <slot name="badges" :item="item" />
          <span v-if="!item.is_active" class="text-xs text-neural-400">({{ t("settings.inactive") }})</span>
        </div>
      </div>

      <div v-if="editable && editingId !== item.id" class="flex gap-2">
        <button type="button" class="details-btn-light" :disabled="busy" @click="startRename(item)">{{ t("buttons.rename") }}</button>
        <button type="button" class="details-btn-light" :disabled="busy" @click="toggle(item)">
          {{ item.is_active ? t("buttons.deactivate") : t("buttons.activate") }}
        </button>
      </div>
    </li>
  </ol>
</template>
