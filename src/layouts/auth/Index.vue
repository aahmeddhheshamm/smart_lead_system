<script setup lang="ts">
import { Icon } from "@iconify/vue";
import BrandLogo from "@/components/UI/BrandLogo.vue";
import LanguageSwitcher from "@/components/layout/LanguageSwitcher.vue";

const BENEFITS = [
  { key: "capture", icon: "lucide:user-plus" },
  { key: "assign", icon: "lucide:users" },
  { key: "followUp", icon: "lucide:bell-ring" },
  { key: "measure", icon: "lucide:chart-column" },
];
</script>

<template>
  <div class="min-h-screen flex bg-dashboardBg">
    <aside class="hidden lg:flex lg:w-[44%] bg-neural-500 text-[#fff] p-12 flex-col justify-between">
      <BrandLogo img-class="h-10" inverted />
      <div class="max-w-md">
        <h2 class="text-3xl font-bold leading-tight !text-[#fff]">{{ $t("app.promise") }}</h2>
        <p class="mt-3 text-[#CBD5E1]">{{ $t("app.tagline") }}</p>
        <ul class="mt-8 flex flex-col gap-4">
          <li v-for="b in BENEFITS" :key="b.key" class="flex items-center gap-3 text-sm text-[#E2E8F0]">
            <span class="w-8 h-8 rounded-lg bg-[#fff]/10 flex items-center justify-center shrink-0">
              <Icon :icon="b.icon" class="w-4 h-4" aria-hidden="true" />
            </span>
            {{ $t(`app.benefits.${b.key}`) }}
          </li>
        </ul>
      </div>
      <p class="text-xs text-[#94A3B8]">© {{ new Date().getFullYear() }} {{ $t("app.name") }}</p>
    </aside>

    <div class="flex-1 flex flex-col">
      <div class="flex items-center justify-between p-4 sm:p-6">
        <BrandLogo class="lg:hidden" img-class="h-8" />
        <span class="hidden lg:block" />
        <LanguageSwitcher />
      </div>
      <main class="flex-1 flex items-start sm:items-center justify-center px-4 pb-10">
        <div class="w-full max-w-md card p-6 sm:p-8 shadow-sm">
          <router-view />
        </div>
      </main>
    </div>
  </div>
</template>
