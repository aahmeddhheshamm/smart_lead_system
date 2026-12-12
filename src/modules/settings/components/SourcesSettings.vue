<script setup lang="ts">
import { computed, ref } from "vue";
import { useQueryClient } from "@tanstack/vue-query";
import { toast } from "vue3-toastify";
import StateBlock from "@/components/feedback/StateBlock.vue";
import SkeletonRows from "@/components/feedback/SkeletonRows.vue";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useAuthorization } from "@/composables/useAuthorization";
import { useErrorMessage } from "@/composables/useErrorMessage";
import { useOrgId, useSources } from "@/composables/useLookups";
import { P } from "@/config/permissions";
import { sourceService } from "@/services/api";
import type { LeadSource } from "@/types/domain";
import ConfigList from "@/modules/settings/components/ConfigList.vue";

// Owner and manager. Names are unique per organization (case-insensitive) — the database reports duplicates.
const { t } = useLocaleSettings();
const { canDo } = useAuthorization();
const { notify } = useErrorMessage();
const queryClient = useQueryClient();
const orgId = useOrgId();
const sourcesQuery = useSources();
const editable = computed(() => canDo(P.sourcesManage));

const refresh = () => queryClient.invalidateQueries({ queryKey: ["lead-sources", orgId.value] });
const update = (id: string, patch: Partial<Pick<LeadSource, "name" | "sort_order" | "is_active">>) => sourceService.update(id, patch);

const newName = ref("");
const adding = ref(false);
const add = async () => {
  const name = newName.value.trim();
  if (!name || adding.value) return;
  adding.value = true;
  try {
    const sort_order = Math.max(0, ...sourcesQuery.all.value.map((s) => s.sort_order)) + 10;
    await sourceService.create(orgId.value, { name, sort_order });
    newName.value = "";
    refresh();
    toast.success(t("settings.sources.added"));
  } catch (e) {
    notify(e);
  } finally {
    adding.value = false;
  }
};
</script>

<template>
  <div class="flex flex-col gap-4 max-w-3xl">
    <div>
      <h2 class="font-semibold text-heading">{{ t("settings.sources.title") }}</h2>
      <p class="text-sm text-neural-400">{{ t("settings.sources.help") }}</p>
    </div>

    <SkeletonRows v-if="sourcesQuery.isPending.value" :rows="6" />
    <StateBlock v-else-if="sourcesQuery.isError.value" kind="error" :error="sourcesQuery.error.value" @retry="sourcesQuery.refetch()" />
    <ConfigList v-else :items="sourcesQuery.all.value" :display-name="sourcesQuery.sourceName" :update="update" :editable="editable" @changed="refresh" />

    <form v-if="editable" class="flex flex-wrap items-end gap-3 pt-2" @submit.prevent="add">
      <div class="flex-1 min-w-48">
        <label class="field-label" for="new-source">{{ t("settings.sources.newSource") }}</label>
        <input id="new-source" v-model="newName" class="field-control" maxlength="80" />
      </div>
      <button type="submit" class="details-btn-light h-10" :disabled="adding || !newName.trim()">{{ t("buttons.add") }}</button>
    </form>
  </div>
</template>
