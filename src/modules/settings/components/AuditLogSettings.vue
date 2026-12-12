<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { keepPreviousData, useQuery } from "@tanstack/vue-query";
import Pagination from "@/components/data/Pagination.vue";
import StateBlock from "@/components/feedback/StateBlock.vue";
import SkeletonRows from "@/components/feedback/SkeletonRows.vue";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useMembers, useOrgId } from "@/composables/useLookups";
import { auditService } from "@/services/api";
import { formatDate } from "@/utils";

// Owner only (RLS). Metadata is not shown: it can hold personal data and the action + entity are enough here.
const { t, label } = useLocaleSettings();
const orgId = useOrgId();
const { memberName } = useMembers();

const page = ref(1);
const pageSize = ref(20);
watch(pageSize, () => (page.value = 1));

const { data, isPending, isError, error, refetch } = useQuery({
  queryKey: computed(() => ["audit-logs", orgId.value, page.value, pageSize.value]),
  queryFn: () => auditService.list(orgId.value, page.value, pageSize.value),
  enabled: computed(() => !!orgId.value),
  placeholderData: keepPreviousData,
});
</script>

<template>
  <div class="flex flex-col gap-4">
    <div>
      <h2 class="font-semibold text-heading">{{ t("settings.audit.title") }}</h2>
      <p class="text-sm text-neural-400">{{ t("settings.audit.help") }}</p>
    </div>

    <SkeletonRows v-if="isPending" :rows="6" />
    <StateBlock v-else-if="isError" kind="error" :error="error" @retry="refetch()" />
    <StateBlock v-else-if="!data?.data.length" kind="empty" :title="t('settings.audit.empty')" />
    <template v-else>
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead class="text-xs text-neural-400">
            <tr>
              <th scope="col" class="text-start font-medium pb-2">{{ t("settings.audit.when") }}</th>
              <th scope="col" class="text-start font-medium pb-2">{{ t("settings.audit.actor") }}</th>
              <th scope="col" class="text-start font-medium pb-2">{{ t("settings.audit.action") }}</th>
              <th scope="col" class="text-start font-medium pb-2">{{ t("settings.audit.entity") }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line">
            <tr v-for="row in data.data" :key="row.id">
              <td class="py-2 whitespace-nowrap">{{ formatDate(row.created_at) }}</td>
              <td class="py-2">{{ row.actor_id ? memberName(row.actor_id) : t("settings.audit.system") }}</td>
              <td class="py-2">{{ label("auditActions", row.action, row.action) }}</td>
              <td class="py-2">{{ label("entities", row.entity_type, row.entity_type) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <Pagination v-model:page="page" v-model:page-size="pageSize" :total="data.total" />
    </template>
  </div>
</template>
