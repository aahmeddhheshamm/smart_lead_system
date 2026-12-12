<script setup lang="ts">
import { computed, ref } from "vue";
import { useQueryClient } from "@tanstack/vue-query";
import { toast } from "vue3-toastify";
import StateBlock from "@/components/feedback/StateBlock.vue";
import SkeletonRows from "@/components/feedback/SkeletonRows.vue";
import StatusBadge from "@/components/UI/StatusBadge.vue";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useAuthorization } from "@/composables/useAuthorization";
import { useErrorMessage } from "@/composables/useErrorMessage";
import { useOrgId, useStages } from "@/composables/useLookups";
import { P } from "@/config/permissions";
import { pipelineService } from "@/services/api";
import { stageColor } from "@/constants/options";
import type { PipelineStage } from "@/types/domain";
import ConfigList from "@/modules/settings/components/ConfigList.vue";

// Owner only. Keys are immutable (they drive translations and colors); Won/Lost flags are chosen once.
const { t } = useLocaleSettings();
const { canDo } = useAuthorization();
const { notify } = useErrorMessage();
const queryClient = useQueryClient();
const orgId = useOrgId();
const stagesQuery = useStages();
const editable = computed(() => canDo(P.stagesManage));

const refresh = () => {
  queryClient.invalidateQueries({ queryKey: ["pipeline-stages", orgId.value] });
  queryClient.invalidateQueries({ queryKey: ["pipeline"] });
};
const update = (id: string, patch: Partial<Pick<PipelineStage, "name" | "sort_order" | "is_active">>) => pipelineService.updateStage(id, patch);

const newName = ref("");
const newKind = ref<"open" | "won" | "lost">("open");
const adding = ref(false);
// Custom stages get a generated key; it only has to match ^[a-z0-9_]{1,50}$ and be unique per organization
const generateKey = () => `custom_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const add = async () => {
  const name = newName.value.trim();
  if (!name || adding.value) return;
  adding.value = true;
  try {
    const all = stagesQuery.all.value;
    // New open stages go before the first closed stage so Won/Lost stay last
    const firstClosed = all.find((s) => s.is_won || s.is_lost);
    const sort_order = newKind.value === "open" && firstClosed ? firstClosed.sort_order - 1 : Math.max(0, ...all.map((s) => s.sort_order)) + 10;
    await pipelineService.createStage(orgId.value, { name, key: generateKey(), sort_order, is_won: newKind.value === "won", is_lost: newKind.value === "lost" });
    newName.value = "";
    newKind.value = "open";
    refresh();
    toast.success(t("settings.pipeline.added"));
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
      <h2 class="font-semibold text-heading">{{ t("settings.pipeline.title") }}</h2>
      <p class="text-sm text-neural-400">{{ t("settings.pipeline.help") }}</p>
    </div>

    <SkeletonRows v-if="stagesQuery.isPending.value" :rows="6" />
    <StateBlock v-else-if="stagesQuery.isError.value" kind="error" :error="stagesQuery.error.value" @retry="stagesQuery.refetch()" />
    <ConfigList v-else :items="stagesQuery.all.value" :display-name="stagesQuery.stageName" :update="update" :editable="editable" @changed="refresh">
      <template #prefix="{ item }">
        <span class="w-2.5 h-2.5 rounded-full shrink-0" :style="{ backgroundColor: stageColor(item) }" aria-hidden="true" />
      </template>
      <template #badges="{ item }">
        <StatusBadge v-if="item.is_won" value="won" :label="t('settings.pipeline.wonStage')" tone="success" />
        <StatusBadge v-if="item.is_lost" value="lost" :label="t('settings.pipeline.lostStage')" tone="danger" />
      </template>
    </ConfigList>

    <form v-if="editable" class="flex flex-wrap items-end gap-3 pt-2" @submit.prevent="add">
      <div class="flex-1 min-w-48">
        <label class="field-label" for="new-stage">{{ t("settings.pipeline.newStage") }}</label>
        <input id="new-stage" v-model="newName" class="field-control" maxlength="80" />
      </div>
      <div>
        <label class="field-label" for="new-stage-kind">{{ t("settings.pipeline.kind") }}</label>
        <select id="new-stage-kind" v-model="newKind" class="field-control w-40">
          <option value="open">{{ t("settings.pipeline.openStage") }}</option>
          <option value="won">{{ t("settings.pipeline.wonStage") }}</option>
          <option value="lost">{{ t("settings.pipeline.lostStage") }}</option>
        </select>
      </div>
      <button type="submit" class="details-btn-light h-10" :disabled="adding || !newName.trim()">{{ t("buttons.add") }}</button>
    </form>
  </div>
</template>
