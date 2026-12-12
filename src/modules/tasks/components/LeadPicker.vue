<script setup lang="ts">
import { ref, useId, watch } from "vue";
import { useField } from "vee-validate";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useOrgId } from "@/composables/useLookups";
import { leadService } from "@/services/api";
import { debounce } from "@/utils";
import type { Lead } from "@/types/domain";

// Searchable lead select for a vee-validate field holding a lead id. Only leads the user can see
// (RLS) are returned, so an agent can only link tasks to their own leads.
const props = defineProps<{ name: string; label: string }>();
const { t } = useLocaleSettings();
const orgId = useOrgId();
const id = useId();
const { value, errorMessage, setValue } = useField<string>(() => props.name);

const term = ref("");
const results = ref<Lead[]>([]);
const selectedName = ref("");
const loading = ref(false);
const open = ref(false);

const search = debounce(async (q: string) => {
  loading.value = true;
  try {
    results.value = (await leadService.list(orgId.value, { search: q, pageSize: 8, sort: "updated_at" })).data;
  } catch {
    results.value = [];
  } finally {
    loading.value = false;
  }
}, 300);

watch(term, (q) => {
  open.value = true;
  search(q);
});

const choose = (lead: Lead) => {
  setValue(lead.id);
  selectedName.value = lead.full_name;
  term.value = "";
  open.value = false;
};
</script>

<template>
  <div class="mb-4 relative">
    <label :for="id" class="field-label">{{ label }}<span class="text-danger ms-0.5" aria-hidden="true">*</span></label>
    <div v-if="value && selectedName" class="field-control flex items-center justify-between">
      <span class="truncate" dir="auto">{{ selectedName }}</span>
      <button type="button" class="text-xs font-medium text-primary-700" @click="setValue(''); selectedName = ''">{{ t("buttons.change") }}</button>
    </div>
    <template v-else>
      <input
          :id="id"
          v-model="term"
          type="search"
          role="combobox"
          :aria-expanded="open"
          :aria-controls="`${id}-list`"
          :aria-invalid="!!errorMessage"
          autocomplete="off"
          dir="auto"
          class="field-control"
          :class="{ '!border-danger': errorMessage }"
          :placeholder="t('tasks.searchLead')"
          @focus="open = true; search(term)"
      />
      <ul v-if="open" :id="`${id}-list`" role="listbox" class="absolute z-30 mt-1 w-full max-h-60 overflow-y-auto rounded-xl border border-line bg-white shadow-lg py-1">
        <li v-if="loading" class="px-3 py-2 text-sm text-neural-300">{{ t("states.loading") }}</li>
        <li v-else-if="!results.length" class="px-3 py-2 text-sm text-neural-300">{{ t("leads.noMatches") }}</li>
        <li v-for="lead in results" v-else :key="lead.id" role="option" :aria-selected="value === lead.id">
          <button type="button" class="w-full px-3 py-2 text-start text-sm hover:bg-gray-200" @click="choose(lead)">
            <span class="block text-heading" dir="auto">{{ lead.full_name }}</span>
            <span class="block text-xs text-neural-300" dir="ltr">{{ lead.phone }}</span>
          </button>
        </li>
      </ul>
    </template>
    <p v-if="errorMessage" class="mt-1 text-xs text-danger" role="alert">{{ errorMessage }}</p>
  </div>
</template>
