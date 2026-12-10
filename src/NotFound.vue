<script setup lang="ts">
import BrandLogo from "@/components/UI/BrandLogo.vue";
</script>

<template>
  <div class="min-h-screen flex flex-col items-center justify-center gap-5 p-6 bg-dashboardBg text-center">
    <BrandLogo img-class="h-10" />
    <p class="font-bold text-primary-700 text-7xl" aria-hidden="true">404</p>
    <h1 class="text-xl">{{ $t("states.notFound.title") }}</h1>
    <p class="text-sm text-neural-300 max-w-sm">{{ $t("states.notFound.message") }}</p>
    <router-link :to="{ name: 'dashboard' }" class="details-btn-outline inline-flex items-center">{{ $t("buttons.backToDashboard") }}</router-link>
  </div>
</template>
