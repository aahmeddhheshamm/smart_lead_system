<script setup lang="ts">
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import TabsNav from "@/components/UI/TabsNav.vue";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useAuthorization } from "@/composables/useAuthorization";
import { P, type Permission } from "@/config/permissions";
import ProfileSettings from "@/modules/settings/components/ProfileSettings.vue";
import OrganizationSettings from "@/modules/settings/components/OrganizationSettings.vue";
import PipelineSettings from "@/modules/settings/components/PipelineSettings.vue";
import SourcesSettings from "@/modules/settings/components/SourcesSettings.vue";
import SubscriptionSettings from "@/modules/settings/components/SubscriptionSettings.vue";
import AuditLogSettings from "@/modules/settings/components/AuditLogSettings.vue";
import AutomationSettings from "@/modules/settings/components/AutomationSettings.vue";

const { t } = useLocaleSettings();
const { can } = useAuthorization();
const route = useRoute();
const router = useRouter();

// Hiding a tab is a convenience only: RLS decides what each role can read or change
const all: Array<{ key: string; component: unknown; permission?: Permission }> = [
  { key: "profile", component: ProfileSettings },
  { key: "organization", component: OrganizationSettings, permission: P.orgSettings },
  { key: "pipeline", component: PipelineSettings, permission: P.stagesManage },
  { key: "sources", component: SourcesSettings, permission: P.sourcesManage },
  { key: "automations", component: AutomationSettings, permission: P.automationsView },
  { key: "subscription", component: SubscriptionSettings },
  { key: "audit", component: AuditLogSettings, permission: P.auditView },
];
const available = computed(() => all.filter((tab) => !tab.permission || can(tab.permission)));
const tabs = computed(() => available.value.map((tab) => ({ key: tab.key, label: t(`settings.tabs.${tab.key}`) })));
const active = computed({
  get: () => (available.value.some((x) => x.key === route.params.tab) ? String(route.params.tab) : "profile"),
  set: (tab: string) => router.replace({ name: "settings", params: { tab } }),
});
const current = computed(() => available.value.find((x) => x.key === active.value)?.component);
</script>

<template>
  <section class="card p-4 sm:p-6">
    <TabsNav v-model="active" :tabs="tabs" />
    <div role="tabpanel" class="pt-6"><component :is="current" :key="active" /></div>
  </section>
</template>
