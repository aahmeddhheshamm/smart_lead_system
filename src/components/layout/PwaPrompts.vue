<script setup lang="ts">
import { ref } from "vue";
import { Icon } from "@iconify/vue";
import { applyUpdate, dismissUpdate, installEvent, needRefresh, promptInstall } from "@/app/pwa";

const INSTALL_DISMISSED = "smartlead.installDismissed";
const installDismissed = ref(localStorage.getItem(INSTALL_DISMISSED) === "1");
const dismissInstall = () => {
  installDismissed.value = true;
  localStorage.setItem(INSTALL_DISMISSED, "1");
};
</script>

<template>
  <div class="fixed z-40 inset-x-3 bottom-20 lg:bottom-4 lg:start-auto lg:end-4 lg:w-96 flex flex-col gap-2 pointer-events-none">
    <div v-if="needRefresh" class="pointer-events-auto card shadow-lg p-4 flex items-start gap-3" role="status">
      <Icon icon="lucide:refresh-cw" class="w-5 h-5 text-primary-700 shrink-0 mt-0.5" aria-hidden="true" />
      <div class="flex-1">
        <p class="text-sm font-medium text-heading">{{ $t("pwa.updateTitle") }}</p>
        <p class="text-xs text-neural-300 mt-0.5">{{ $t("pwa.updateBody") }}</p>
        <div class="flex gap-2 mt-3">
          <button type="button" class="h-8 px-3 rounded-lg bg-primary-700 text-[#fff] text-xs font-medium" @click="applyUpdate">{{ $t("pwa.reload") }}</button>
          <button type="button" class="h-8 px-3 rounded-lg border border-line text-xs" @click="dismissUpdate">{{ $t("pwa.later") }}</button>
        </div>
      </div>
    </div>
    <div v-else-if="installEvent && !installDismissed" class="pointer-events-auto card shadow-lg p-4 flex items-start gap-3" role="status">
      <Icon icon="lucide:smartphone" class="w-5 h-5 text-primary-700 shrink-0 mt-0.5" aria-hidden="true" />
      <div class="flex-1">
        <p class="text-sm font-medium text-heading">{{ $t("pwa.installTitle") }}</p>
        <p class="text-xs text-neural-300 mt-0.5">{{ $t("pwa.installBody") }}</p>
        <div class="flex gap-2 mt-3">
          <button type="button" class="h-8 px-3 rounded-lg bg-primary-700 text-[#fff] text-xs font-medium" @click="promptInstall">{{ $t("pwa.install") }}</button>
          <button type="button" class="h-8 px-3 rounded-lg border border-line text-xs" @click="dismissInstall">{{ $t("pwa.notNow") }}</button>
        </div>
      </div>
    </div>
  </div>
</template>
