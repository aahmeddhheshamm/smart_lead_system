<script setup lang="ts">
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useAuthorization } from "@/composables/useAuthorization";
import { useMembers, useOptions, useSources, useStages } from "@/composables/useLookups";
import { P } from "@/config/permissions";
import { LEAD_PURPOSES, PROPERTY_TYPES } from "@/types/domain";
import type { LeadFilterState } from "@/modules/leads/composables/useLeadFilters";

const filters = defineModel<LeadFilterState>({ required: true });
defineProps<{ activeCount: number }>();
const emit = defineEmits<{ (e: "reset"): void }>();

const { t } = useLocaleSettings();
const { can } = useAuthorization();
const { stageOptions } = useStages();
const { sourceOptions } = useSources();
const { memberOptions } = useMembers();
const purposeOptions = useOptions("purposes", LEAD_PURPOSES);
const propertyTypeOptions = useOptions("propertyTypes", PROPERTY_TYPES);

const numberOrNull = (e: Event) => {
  const v = (e.target as HTMLInputElement).value;
  return v === "" ? null : Math.max(0, Number(v));
};
</script>

<template>
  <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-x-4 gap-y-3 pt-4 border-t border-line">
    <div>
      <label for="f-stage" class="field-label">{{ t("fields.stage") }}</label>
      <MultiSelect v-model="filters.stageIds" input-id="f-stage" :options="stageOptions" option-label="name" option-value="id" :placeholder="t('fields.all')" display="chip" class="w-full" :max-selected-labels="2" />
    </div>
    <div>
      <label for="f-source" class="field-label">{{ t("fields.source") }}</label>
      <MultiSelect v-model="filters.sourceIds" input-id="f-source" :options="sourceOptions" option-label="name" option-value="id" :placeholder="t('fields.all')" display="chip" class="w-full" :max-selected-labels="2" />
    </div>
    <div v-if="can(P.leadsViewAll)">
      <label for="f-agent" class="field-label">{{ t("fields.assignedAgent") }}</label>
      <select id="f-agent" v-model="filters.assignedTo" class="field-control">
        <option value="">{{ t("fields.all") }}</option>
        <option value="unassigned">{{ t("leads.unassigned") }}</option>
        <option v-for="m in memberOptions" :key="m.id" :value="m.id">{{ m.name }}</option>
      </select>
    </div>
    <div>
      <label for="f-purpose" class="field-label">{{ t("fields.purpose") }}</label>
      <select id="f-purpose" v-model="filters.purpose" class="field-control">
        <option value="">{{ t("fields.all") }}</option>
        <option v-for="o in purposeOptions" :key="o.id" :value="o.id">{{ o.name }}</option>
      </select>
    </div>
    <div>
      <label for="f-type" class="field-label">{{ t("fields.propertyType") }}</label>
      <MultiSelect v-model="filters.propertyTypes" input-id="f-type" :options="propertyTypeOptions" option-label="name" option-value="id" :placeholder="t('fields.all')" display="chip" class="w-full" :max-selected-labels="2" />
    </div>
    <fieldset>
      <legend class="field-label">{{ t("fields.budgetEgp") }}</legend>
      <div class="flex items-center gap-2">
        <input :value="filters.budgetFrom ?? ''" type="number" min="0" step="100000" inputmode="numeric" dir="ltr" class="field-control" :aria-label="t('fields.budgetFrom')" :placeholder="t('fields.from')" @change="filters.budgetFrom = numberOrNull($event)" />
        <input :value="filters.budgetTo ?? ''" type="number" min="0" step="100000" inputmode="numeric" dir="ltr" class="field-control" :aria-label="t('fields.budgetTo')" :placeholder="t('fields.to')" @change="filters.budgetTo = numberOrNull($event)" />
      </div>
    </fieldset>
    <fieldset class="sm:col-span-2 xl:col-span-1">
      <legend class="field-label">{{ t("fields.createdBetween") }}</legend>
      <div class="flex items-center gap-2">
        <input v-model="filters.createdFrom" type="date" class="field-control" :aria-label="t('fields.createdFrom')" />
        <input v-model="filters.createdTo" type="date" class="field-control" :aria-label="t('fields.createdTo')" />
      </div>
    </fieldset>
    <div class="flex items-end gap-4 pb-1">
      <label v-if="can(P.leadsArchive)" class="flex items-center gap-2 text-sm text-heading h-10">
        <input v-model="filters.archived" type="checkbox" class="w-4 h-4 accent-primary-700" />
        {{ t("leads.showArchived") }}
      </label>
      <button v-if="activeCount" type="button" class="h-10 text-sm font-medium text-primary-700 hover:underline" @click="emit('reset')">
        {{ t("buttons.clearFilters") }} ({{ activeCount }})
      </button>
    </div>
  </div>
</template>
