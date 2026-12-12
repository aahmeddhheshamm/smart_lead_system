<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { Icon } from "@iconify/vue";
import { useAuthStore } from "@/store/auth";

// Read-only subscription and offline notices. Live CRM actions need a connection: nothing is
// queued offline, so the user is told instead of being shown actions that would fail.
const auth = useAuthStore();
const online = ref(typeof navigator === "undefined" ? true : navigator.onLine);
const update = () => (online.value = navigator.onLine);

onMounted(() => {
  window.addEventListener("online", update);
  window.addEventListener("offline", update);
});
onBeforeUnmount(() => {
  window.removeEventListener("online", update);
  window.removeEventListener("offline", update);
});
</script>

<template>
  <div>
    <div v-if="!online" class="bg-neural-500 text-[#fff] text-sm px-4 py-2 flex items-center gap-2" role="status">
      <Icon icon="lucide:wifi-off" class="w-4 h-4 shrink-0" aria-hidden="true" />
      {{ $t("banners.offline") }}
    </div>
    <div v-if="auth.organization && !auth.canWrite" class="bg-warning/15 text-[#92400E] text-sm px-4 py-2 flex flex-wrap items-center gap-2" role="status">
      <Icon icon="lucide:lock" class="w-4 h-4 shrink-0" aria-hidden="true" />
      <span>{{ $t("banners.readOnly") }}</span>
      <router-link :to="{ name: 'settings', params: { tab: 'subscription' } }" class="font-medium underline">{{ $t("banners.viewSubscription") }}</router-link>
    </div>
  </div>
</template>
