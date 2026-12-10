<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/vue-query";
import { Icon } from "@iconify/vue";
import { toast } from "vue3-toastify";
import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/vue";
import MainButton from "@/components/buttons/MainButton.vue";
import MainModal from "@/components/UI/modals/MainModal.vue";
import ConfirmDialog from "@/components/UI/modals/ConfirmDialog.vue";
import UserAvatar from "@/components/UI/UserAvatar.vue";
import Pagination from "@/components/data/Pagination.vue";
import StateBlock from "@/components/feedback/StateBlock.vue";
import SkeletonRows from "@/components/feedback/SkeletonRows.vue";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useAuthorization } from "@/composables/useAuthorization";
import { useMembers, useOrgId, useSources } from "@/composables/useLookups";
import { P } from "@/config/permissions";
import { leadService, type LeadSort } from "@/services/api";
import type { Lead } from "@/types/domain";
import { debounce, formatBudget, formatDate, fromNow, isOverdue } from "@/utils";
import LeadForm from "@/modules/leads/components/LeadForm.vue";
import LeadFilters from "@/modules/leads/components/LeadFilters.vue";
import StageBadge from "@/modules/leads/components/StageBadge.vue";
import AssignDialog from "@/modules/leads/components/AssignDialog.vue";
import { useLeadFilters } from "@/modules/leads/composables/useLeadFilters";

const { t } = useLocaleSettings();
const { can, canDo } = useAuthorization();
const router = useRouter();
const route = useRoute();
const queryClient = useQueryClient();
const orgId = useOrgId();
const { memberName } = useMembers();
const { byId: sourcesById, sourceName } = useSources();

const { filters, reset, toggleSort, activeCount, query } = useLeadFilters();
const showFilters = ref(activeCount.value > 0);
const page = ref(1);
const pageSize = ref(20);

// search is debounced; superseded requests are dropped by the query key change
const searchInput = ref(filters.search);
const applySearch = debounce((v: string) => (filters.search = v), 350);
watch(searchInput, applySearch);
watch(query, () => (page.value = 1), { deep: true });

const { data, isPending, isError, error, refetch, isFetching } = useQuery({
  queryKey: computed(() => ["leads", orgId.value, "list", query.value, page.value, pageSize.value]),
  queryFn: () => leadService.list(orgId.value, { ...query.value, page: page.value, pageSize: pageSize.value }),
  enabled: computed(() => !!orgId.value),
  placeholderData: keepPreviousData,
});
const leads = computed<Lead[]>(() => data.value?.data ?? []);
const total = computed(() => data.value?.total ?? 0);
const isFiltered = computed(() => activeCount.value > 0 || !!filters.search || filters.archived);

const showCreate = ref(false);
// Dashboard "New lead" shortcut opens the form once, then drops the flag from the URL
if (route.query.new === "1") {
  showCreate.value = canDo(P.leadsCreate);
  router.replace({ query: { ...route.query, new: undefined } });
}
const openLead = (id: string) => router.push({ name: "leadDetails", params: { id } });

const assigning = ref<Lead | null>(null);
const showAssign = ref(false);
const archiving = ref<Lead | null>(null);
const showArchive = ref(false);

const archiveAction = async () => {
  const lead = archiving.value!;
  if (lead.archived_at) await leadService.restore(lead.id);
  else await leadService.archive(lead.id);
  toast.success(lead.archived_at ? t("leads.restored") : t("leads.archived"));
  ["leads", "pipeline", "dashboard"].forEach((k) => queryClient.invalidateQueries({ queryKey: [k] }));
};

const COLUMNS: Array<{ key: string; label: string; sort?: LeadSort }> = [
  { key: "name", label: "fields.lead", sort: "full_name" },
  { key: "stage", label: "fields.stage" },
  { key: "source", label: "fields.source" },
  { key: "agent", label: "fields.assignedAgent" },
  { key: "purpose", label: "fields.purpose" },
  { key: "budget", label: "fields.budget", sort: "budget_max" },
  { key: "followUp", label: "fields.nextFollowUp", sort: "next_follow_up_at" },
  { key: "updated", label: "fields.updatedAt", sort: "updated_at" },
];
const ariaSort = (col: { sort?: LeadSort }) =>
    !col.sort || filters.sort !== col.sort ? undefined : filters.ascending ? "ascending" : "descending";
</script>

<template>
  <div class="flex flex-col gap-4">
    <MainModal v-model:visible="showCreate" header-title="leads.newLead" position="right" width="min(46rem, 100vw)">
      <LeadForm v-if="showCreate" @saved="(lead) => { showCreate = false; openLead(lead.id) }" @close="showCreate = false" @open="(id) => { showCreate = false; openLead(id) }" />
    </MainModal>
    <AssignDialog v-model:visible="showAssign" :lead="assigning" />
    <ConfirmDialog
        v-model:visible="showArchive"
        :title="archiving?.archived_at ? t('leads.restoreTitle') : t('leads.archiveTitle')"
        :message="archiving?.archived_at ? t('leads.restoreBody', { name: archiving?.full_name }) : t('leads.archiveBody', { name: archiving?.full_name })"
        :confirm-text="archiving?.archived_at ? 'leads.restore' : 'leads.archive'"
        :danger="!archiving?.archived_at"
        :action="archiveAction"
    />

    <section class="card p-4 sm:p-5">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div class="flex items-center gap-2 flex-1 min-w-0">
          <div class="relative flex-1 max-w-md">
            <Icon icon="lucide:search" class="absolute top-1/2 -translate-y-1/2 start-3 w-4 h-4 text-neural-300" aria-hidden="true" />
            <input
                v-model="searchInput"
                type="search"
                class="field-control !ps-9"
                :placeholder="t('leads.searchPlaceholder')"
                :aria-label="t('leads.searchPlaceholder')"
                dir="auto"
            />
          </div>
          <button
              type="button"
              class="h-10 px-3 inline-flex items-center gap-2 rounded-lg border text-sm font-medium"
              :class="showFilters || activeCount ? 'border-primary-700 text-primary-700 bg-primary-50' : 'border-line text-heading bg-white hover:bg-gray-200'"
              :aria-expanded="showFilters"
              aria-controls="lead-filters"
              @click="showFilters = !showFilters"
          >
            <Icon icon="lucide:sliders-horizontal" class="w-4 h-4" aria-hidden="true" />
            <span class="hidden sm:inline">{{ t("buttons.filters") }}</span>
            <span v-if="activeCount" class="min-w-5 h-5 px-1 rounded-full bg-primary-700 text-[#fff] text-xs flex items-center justify-center">{{ activeCount }}</span>
          </button>
        </div>
        <MainButton v-if="canDo(P.leadsCreate)" text="leads.newLead" is-add-btn @action="showCreate = true" />
      </div>
      <LeadFilters v-show="showFilters" id="lead-filters" v-model="filters" :active-count="activeCount" class="mt-4" @reset="reset" />
    </section>

    <section class="card p-4 sm:p-5" :aria-busy="isFetching">
      <div class="flex items-center justify-between mb-3">
        <h2 class="text-base font-semibold">
          {{ filters.archived ? t("leads.archivedLeads") : t("nav.leads") }}
          <span v-if="data" class="text-sm font-normal text-neural-300">({{ total }})</span>
        </h2>
      </div>

      <SkeletonRows v-if="isPending" :rows="6" />
      <StateBlock v-else-if="isError" kind="error" :error="error" @retry="refetch()" />
      <StateBlock v-else-if="!leads.length && isFiltered" kind="empty" :title="t('leads.noMatches')" :message="t('leads.noMatchesHint')">
        <button type="button" class="details-btn-outline !h-9" @click="reset(); searchInput = ''; filters.archived = false">{{ t("buttons.clearFilters") }}</button>
      </StateBlock>
      <StateBlock v-else-if="!leads.length" kind="empty" icon="lucide:users" :title="t('leads.emptyTitle')" :message="t('leads.emptyBody')">
        <MainButton v-if="canDo(P.leadsCreate)" text="leads.newLead" is-add-btn @action="showCreate = true" />
      </StateBlock>

      <template v-else>
        <!-- desktop: table -->
        <div class="hidden lg:block overflow-x-auto -mx-5">
          <table class="w-full text-sm">
            <thead>
              <tr class="bg-tableHeader text-start">
                <th v-for="col in COLUMNS" :key="col.key" scope="col" class="px-4 py-3 text-start font-semibold text-heading whitespace-nowrap" :aria-sort="ariaSort(col)">
                  <button v-if="col.sort" type="button" class="inline-flex items-center gap-1 hover:text-primary-700" @click="toggleSort(col.sort)">
                    {{ t(col.label) }}
                    <Icon :icon="filters.sort === col.sort ? (filters.ascending ? 'lucide:arrow-up' : 'lucide:arrow-down') : 'lucide:arrow-up-down'" class="w-3.5 h-3.5" :class="filters.sort === col.sort ? '' : 'text-neural-200'" aria-hidden="true" />
                  </button>
                  <template v-else>{{ t(col.label) }}</template>
                </th>
                <th scope="col" class="px-4 py-3"><span class="sr-only">{{ t("fields.actions") }}</span></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-line">
              <tr v-for="lead in leads" :key="lead.id" class="hover:bg-gray-300 cursor-pointer" @click="openLead(lead.id)">
                <td class="px-4 py-3">
                  <router-link :to="{ name: 'leadDetails', params: { id: lead.id } }" class="flex items-center gap-3 min-w-0 focus-visible:outline-offset-4" @click.stop>
                    <UserAvatar :name="lead.full_name" size="sm" />
                    <span class="min-w-0">
                      <span class="block font-semibold text-heading truncate max-w-[14rem]" dir="auto">{{ lead.full_name }}</span>
                      <span class="block text-xs text-neural-300" dir="ltr">{{ lead.phone }}</span>
                    </span>
                  </router-link>
                </td>
                <td class="px-4 py-3"><StageBadge :stage-id="lead.stage_id" /></td>
                <td class="px-4 py-3 text-neural-400 whitespace-nowrap">{{ lead.source_id ? sourceName(sourcesById.get(lead.source_id)) : "—" }}</td>
                <td class="px-4 py-3 whitespace-nowrap">
                  <span v-if="lead.assigned_to" class="text-neural-400" dir="auto">{{ memberName(lead.assigned_to) }}</span>
                  <span v-else class="text-xs px-2 py-0.5 rounded-md bg-warning/15 text-[#92400E]">{{ t("leads.unassigned") }}</span>
                </td>
                <td class="px-4 py-3 text-neural-400">{{ lead.purpose ? t(`purposes.${lead.purpose}`) : "—" }}</td>
                <td class="px-4 py-3 text-neural-400 whitespace-nowrap" dir="ltr">{{ formatBudget(lead.budget_min, lead.budget_max) }}</td>
                <td class="px-4 py-3 whitespace-nowrap">
                  <span v-if="lead.next_follow_up_at" :class="isOverdue(lead.next_follow_up_at) ? 'text-danger font-medium' : 'text-neural-400'" :title="formatDate(lead.next_follow_up_at)">
                    <Icon v-if="isOverdue(lead.next_follow_up_at)" icon="lucide:alarm-clock" class="inline w-3.5 h-3.5 -mt-0.5" aria-hidden="true" />
                    {{ isOverdue(lead.next_follow_up_at) ? t("leads.overdue") + " · " : "" }}{{ fromNow(lead.next_follow_up_at) }}
                  </span>
                  <span v-else class="text-xs text-[#92400E]">{{ t("leads.noFollowUp") }}</span>
                </td>
                <td class="px-4 py-3 text-neural-300 whitespace-nowrap" :title="formatDate(lead.updated_at)">{{ fromNow(lead.updated_at) }}</td>
                <td class="px-2 py-3 text-end" @click.stop>
                  <Menu v-if="canDo(P.leadsAssign, P.leadsArchive)" as="div" class="relative inline-block">
                    <MenuButton class="w-8 h-8 rounded-lg hover:bg-gray-200 flex items-center justify-center" :aria-label="t('leads.actionsFor', { name: lead.full_name })">
                      <Icon icon="lucide:ellipsis-vertical" class="w-4 h-4" aria-hidden="true" />
                    </MenuButton>
                    <MenuItems class="absolute z-20 end-0 mt-1 w-44 rounded-xl border border-line bg-white shadow-lg py-1 text-start focus:outline-none">
                      <MenuItem v-if="can(P.leadsAssign) && !lead.archived_at" v-slot="{ active }">
                        <button type="button" class="w-full px-3 py-2 text-sm text-start flex items-center gap-2" :class="active ? 'bg-gray-200' : ''" @click="assigning = lead; showAssign = true">
                          <Icon icon="lucide:user-round-cog" class="w-4 h-4" aria-hidden="true" />{{ t("leads.assign") }}
                        </button>
                      </MenuItem>
                      <MenuItem v-if="can(P.leadsArchive)" v-slot="{ active }">
                        <button type="button" class="w-full px-3 py-2 text-sm text-start flex items-center gap-2" :class="[active ? 'bg-gray-200' : '', lead.archived_at ? '' : 'text-danger']" @click="archiving = lead; showArchive = true">
                          <Icon :icon="lead.archived_at ? 'lucide:archive-restore' : 'lucide:archive'" class="w-4 h-4" aria-hidden="true" />{{ lead.archived_at ? t("leads.restore") : t("leads.archive") }}
                        </button>
                      </MenuItem>
                    </MenuItems>
                  </Menu>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- mobile & tablet: cards -->
        <div class="lg:hidden flex flex-col gap-2">
          <div class="flex items-center gap-2 mb-1">
            <label for="m-sort" class="text-xs text-neural-300">{{ t("leads.sortBy") }}</label>
            <select id="m-sort" v-model="filters.sort" class="h-8 rounded-lg border border-line bg-white px-2 text-xs">
              <option value="created_at">{{ t("fields.createdAt") }}</option>
              <option value="updated_at">{{ t("fields.updatedAt") }}</option>
              <option value="next_follow_up_at">{{ t("fields.nextFollowUp") }}</option>
              <option value="full_name">{{ t("fields.fullName") }}</option>
              <option value="budget_max">{{ t("fields.budget") }}</option>
            </select>
          </div>
          <router-link v-for="lead in leads" :key="lead.id" :to="{ name: 'leadDetails', params: { id: lead.id } }" class="block rounded-xl border border-line p-3 hover:border-primary-300">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <p class="font-semibold text-heading truncate" dir="auto">{{ lead.full_name }}</p>
                <p class="text-xs text-neural-300" dir="ltr">{{ lead.phone }}</p>
              </div>
              <StageBadge :stage-id="lead.stage_id" />
            </div>
            <div class="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-neural-400">
              <span v-if="lead.purpose">{{ t(`purposes.${lead.purpose}`) }}<template v-if="lead.property_type"> · {{ t(`propertyTypes.${lead.property_type}`) }}</template></span>
              <span v-if="lead.budget_min != null || lead.budget_max != null" dir="ltr">{{ formatBudget(lead.budget_min, lead.budget_max) }}</span>
              <span dir="auto">{{ memberName(lead.assigned_to) }}</span>
            </div>
            <p class="mt-2 text-xs" :class="lead.next_follow_up_at ? (isOverdue(lead.next_follow_up_at) ? 'text-danger font-medium' : 'text-neural-300') : 'text-[#92400E]'">
              <Icon icon="lucide:calendar-clock" class="inline w-3.5 h-3.5 -mt-0.5" aria-hidden="true" />
              {{ lead.next_follow_up_at ? `${isOverdue(lead.next_follow_up_at) ? t("leads.overdue") + " · " : ""}${fromNow(lead.next_follow_up_at)}` : t("leads.noFollowUp") }}
            </p>
          </router-link>
        </div>

        <Pagination v-model:page="page" v-model:page-size="pageSize" :total="total" />
      </template>
    </section>
  </div>
</template>
