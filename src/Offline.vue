<script setup lang="ts">
import { ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import BrandLogo from "@/components/UI/BrandLogo.vue";
import StateBlock from "@/components/feedback/StateBlock.vue";
import { useAuthStore } from "@/store/auth";
import { safeRedirect } from "@/app/router/guards";

// Offline fallback: the app shell is cached by the service worker, CRM data never is.
const auth = useAuthStore();
const route = useRoute();
const router = useRouter();
const retrying = ref(false);

const retry = async () => {
  retrying.value = true;
  try {
    await auth.retryInit();
    if (!auth.offline) router.replace(safeRedirect(route.query.redirect) ?? { name: "dashboard" });
  } finally {
    retrying.value = false;
  }
};
</script>

<template>
  <div class="min-h-screen flex flex-col items-center justify-center gap-6 p-6 bg-dashboardBg">
    <BrandLogo img-class="h-10" />
    <div class="card w-full max-w-md px-6">
      <StateBlock kind="offline" :aria-busy="retrying" @retry="retry" />
    </div>
  </div>
</template>
