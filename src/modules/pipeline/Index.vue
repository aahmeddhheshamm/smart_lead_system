<script setup lang="ts">
import { computed, ref, watch } from "vue";
import draggable from "vuedraggable";
import { useRouter } from "vue-router";
import { useQuery, useQueryClient } from "@tanstack/vue-query";
import { Icon } from "@iconify/vue";
import { toast } from "vue3-toastify";
import UserAvatar from "@/components/UI/UserAvatar.vue";
import StateBlock from "@/components/feedback/StateBlock.vue";
import SkeletonRows from "@/components/feedback/SkeletonRows.vue";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useErrorMessage } from "@/composables/useErrorMessage";
import { useAuthorization } from "@/composables/useAuthorization";
import { useMembers, useOptions, useOrgId, useStages } from "@/composables/useLookups";
import { P } from "@/config/permissions";
import { stageColor } from "@/constants/options";
import { leadService } from "@/services/api";
import { LEAD_PURPOSES, type Lead } from "@/types/domain";
import { debounce, formatBudget, formatNumber, fromNow, isOverdue } from "@/utils";
import MoveStageDialog from "@/modules/leads/components/MoveStageDialog.vue";
import { needsDialog, rollbackMove, type BoardColumn, type PendingMove } from "@/modules/pipeline/board";

const PER_STAGE = 50;

const { t } = useLocaleSettings();
const { notify } = useErrorMessage();
const { can, canDo } = useAuthorization();
const router = useRouter();
const queryClient = useQueryClient();
const orgId = useOrgId();
const { stages, isPending: stagesPending, stageName } = useStages();
const { memberOptions, memberName } = useMembers();
const purposeOptions = useOptions("purposes", LEAD_PURPOSES);

const search = ref("");
const debounced = ref("");
watch(search, debounce((v: string) => (debounced.value = v), 300));
const assignedTo = ref("");
const purpose = ref("");

const filters = computed(() => ({ search: debounced.value, assignedTo: assignedTo.value || null, purpose: (purpose.value || null) as any }));
const { data, isPending, isError, error, refetch } = useQuery({
  queryKey: computed(() => ["pipeline", orgId.value, stages.value.map((s) => s.id), filters.value]),
  queryFn: () => leadService.board(orgId.value, stages.value, filters.value, PER_STAGE),
  enabled: computed(() => !!orgId.value && stages.value.length > 0),
});

// local copy the board mutates while dragging; replaced by every fresh server response
const columns = ref<BoardColumn[]>([]);
watch(data, (cols) => (columns.value = (cols ?? []).map((c) => ({ ...c, leads: [...c.leads] }))), { immediate: true });

const canMove = computed(() => canDo(P.leadsUpdate));
const saving = ref<Set<string>>(new Set());
const pending = ref<PendingMove | null>(null);
const dialogLead = ref<Lead | null>(null);
const dialogStageId = ref<string | null>(null);
const showDialog = ref(false);

const refresh = () => ["pipeline", "leads", "dashboard", "activities"].forEach((k) => queryClient.invalidateQueries({ queryKey: [k] }));

// Waits for the server; on failure the card goes back to where it was and the reason is shown
const commit = async (move: PendingMove) => {
  saving.value.add(move.leadId);
  try {
    await leadService.moveStage(move.leadId, move.toStageId);
    const stage = stages.value.find((s) => s.id === move.toStageId);
    toast.success(t("leads.movedTo", { stage: stageName(stage) }));
    refresh();
  } catch (e) {
    rollbackMove(columns.value, move);
    notify(e);
  } finally {
    saving.value.delete(move.leadId);
  }
};

// vuedraggable fires `removed` on the source and `added` on the target column
let lastRemoved: { leadId: string; fromStageId: string; fromIndex: number } | null = null;
const onChange = (column: BoardColumn, evt: any) => {
  if (evt.removed) lastRemoved = { leadId: evt.removed.element.id, fromStageId: column.stage.id, fromIndex: evt.removed.oldIndex };
  if (!evt.added) return;
  const lead: Lead = evt.added.element;
  const from = lastRemoved?.leadId === lead.id ? lastRemoved : { leadId: lead.id, fromStageId: lead.stage_id, fromIndex: 0 };
  lastRemoved = null;
  const fromCol = columns.value.find((c) => c.stage.id === from.fromStageId);
  if (fromCol) fromCol.total = Math.max(0, fromCol.total - 1);
  column.total += 1;
  const move: PendingMove = { leadId: lead.id, fromStageId: from.fromStageId, toStageId: column.stage.id, fromIndex: from.fromIndex };

  if (needsDialog(column.stage)) {
    // Lost needs a reason (and Won may take a deal value): ask first, undo if cancelled
    pending.value = move;
    dialogLead.value = { ...lead, stage_id: from.fromStageId };
    dialogStageId.value = column.stage.id;
    showDialog.value = true;
    return;
  }
  commit(move);
};

const onDialogMoved = () => {
  pending.value = null;
  refresh();
};
const onDialogCancel = () => {
  if (pending.value) rollbackMove(columns.value, pending.value);
  pending.value = null;
};

// Keyboard / screen-reader alternative to dragging
const openMove = (lead: Lead) => {
  pending.value = null;
  dialogLead.value = lead;
  dialogStageId.value = null;
  showDialog.value = true;
};

const openLead = (id: string) => router.push({ name: "leadDetails", params: { id } });
</script>

<template>
  <div class="flex flex-col gap-4">
    <MoveStageDialog v-model:visible="showDialog" :lead="dialogLead" :preset-stage-id="dialogStageId" @moved="onDialogMoved" @cancel="onDialogCancel" />

    <section class="card p-4">
      <div class="flex flex-col md:flex-row md:items-center gap-3">
        <div class="relative flex-1 max-w-sm">
          <Icon icon="lucide:search" class="absolute top-1/2 -translate-y-1/2 start-3 w-4 h-4 text-neural-300" aria-hidden="true" />
          <input v-model="search" type="search" dir="auto" class="field-control !ps-9" :placeholder="t('leads.searchPlaceholder')" :aria-label="t('leads.searchPlaceholder')" />
        </div>
        <select v-if="can(P.leadsViewAll)" v-model="assignedTo" class="field-control md:w-52" :aria-label="t('fields.assignedAgent')">
          <option value="">{{ t("pipeline.allAgents") }}</option>
          <option value="unassigned">{{ t("leads.unassigned") }}</option>
          <option v-for="m in memberOptions" :key="m.id" :value="m.id">{{ m.name }}</option>
        </select>
        <select v-model="purpose" class="field-control md:w-40" :aria-label="t('fields.purpose')">
          <option value="">{{ t("pipeline.allPurposes") }}</option>
          <option v-for="o in purposeOptions" :key="o.id" :value="o.id">{{ o.name }}</option>
        </select>
        <router-link :to="{ name: 'leads' }" class="details-btn-light inline-flex items-center justify-center gap-2 md:ms-auto">
          <Icon icon="lucide:table" class="w-4 h-4" aria-hidden="true" />{{ t("pipeline.listView") }}
        </router-link>
      </div>
      <p class="text-xs text-neural-300 mt-2">{{ canMove ? t("pipeline.dragHint") : t("pipeline.readOnly") }}</p>
    </section>

    <SkeletonRows v-if="stagesPending || isPending" :rows="4" height="h-24" />
    <div v-else-if="isError" class="card"><StateBlock kind="error" :error="error" @retry="refetch()" /></div>
    <div v-else-if="!stages.length" class="card"><StateBlock kind="empty" :title="t('pipeline.noStages')" /></div>

    <div v-else class="flex gap-3 overflow-x-auto pb-3 snap-x snap-mandatory" role="list" :aria-label="t('nav.pipeline')">
      <section
          v-for="col in columns"
          :key="col.stage.id"
          role="listitem"
          :aria-label="`${stageName(col.stage)} (${col.total})`"
          class="snap-start shrink-0 w-[85vw] sm:w-72 rounded-xl bg-gray-200 border border-line flex flex-col max-h-[calc(100vh-16rem)]"
      >
        <header class="px-3 py-2.5 bg-white rounded-t-xl border-b border-line" :style="{ borderTop: `3px solid ${stageColor(col.stage)}` }">
          <div class="flex items-center justify-between gap-2">
            <h2 class="text-sm font-semibold text-heading truncate">{{ stageName(col.stage) }}</h2>
            <span class="text-xs px-2 py-0.5 rounded-full bg-gray-200 text-neural-400 tabular-nums">{{ formatNumber(col.total) }}</span>
          </div>
        </header>

        <draggable
            :list="col.leads"
            item-key="id"
            group="pipeline"
            :disabled="!canMove"
            :animation="160"
            ghost-class="opacity-40"
            :filter="'.no-drag'"
            :prevent-on-filter="false"
            class="flex-1 overflow-y-auto p-2 flex flex-col gap-2 min-h-[6rem]"
            @change="(evt: any) => onChange(col, evt)"
        >
          <template #item="{ element: lead }">
            <article
                class="bg-white rounded-lg border border-line p-3 hover:border-primary-300"
                :class="[canMove && !saving.has(lead.id) ? 'cursor-grab active:cursor-grabbing' : '', saving.has(lead.id) ? 'opacity-60 no-drag' : '']"
                :aria-busy="saving.has(lead.id)"
            >
              <div class="flex items-start justify-between gap-2">
                <button type="button" class="no-drag text-start text-sm font-semibold text-heading hover:text-primary-700 line-clamp-2" dir="auto" @click="openLead(lead.id)">
                  {{ lead.full_name }}
                </button>
                <button
                    v-if="canMove"
                    type="button"
                    class="no-drag w-7 h-7 shrink-0 rounded-md hover:bg-gray-200 flex items-center justify-center text-neural-300"
                    :aria-label="t('pipeline.moveLead', { name: lead.full_name })"
                    :disabled="saving.has(lead.id)"
                    @click="openMove(lead)"
                >
                  <Icon icon="lucide:arrow-right-left" class="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
              <p class="text-xs text-neural-300 mt-1 truncate">
                <template v-if="lead.purpose">{{ t(`purposes.${lead.purpose}`) }}</template>
                <template v-if="lead.property_type"> · {{ t(`propertyTypes.${lead.property_type}`) }}</template>
                <template v-if="lead.preferred_locations?.length"> · <span dir="auto">{{ lead.preferred_locations[0] }}</span></template>
              </p>
              <p v-if="lead.budget_min != null || lead.budget_max != null" class="text-xs text-neural-400 mt-0.5" dir="ltr">{{ formatBudget(lead.budget_min, lead.budget_max) }}</p>
              <div class="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-line">
                <span class="flex items-center gap-1.5 text-xs text-neural-400 min-w-0">
                  <UserAvatar :name="lead.assigned_to ? memberName(lead.assigned_to) : null" size="xs" />
                  <span class="truncate" dir="auto">{{ memberName(lead.assigned_to) }}</span>
                </span>
                <span v-if="lead.next_follow_up_at" class="text-[11px] shrink-0" :class="isOverdue(lead.next_follow_up_at) ? 'text-danger font-medium' : 'text-neural-300'">
                  <Icon icon="lucide:clock" class="inline w-3 h-3 -mt-0.5" aria-hidden="true" />
                  <span class="sr-only">{{ isOverdue(lead.next_follow_up_at) ? t("leads.overdue") : t("fields.nextFollowUp") }}</span>
                  {{ fromNow(lead.next_follow_up_at) }}
                </span>
              </div>
            </article>
          </template>
          <template #footer>
            <p v-if="!col.leads.length" class="text-xs text-neural-300 text-center py-6">{{ t("pipeline.emptyColumn") }}</p>
            <p v-else-if="col.total > col.leads.length" class="text-xs text-neural-300 text-center py-2">
              {{ t("pipeline.moreInList", { count: col.total - col.leads.length }) }}
            </p>
          </template>
        </draggable>
      </section>
    </div>
  </div>
</template>
