<script setup lang="ts">
import StateBlock from "@/components/feedback/StateBlock.vue";
</script>

<template>
  <div class="card">
    <StateBlock kind="forbidden">
      <router-link :to="{ name: 'dashboard' }" class="details-btn-outline inline-flex items-center !h-9">{{ $t("buttons.backToDashboard") }}</router-link>
    </StateBlock>
  </div>
</template>
