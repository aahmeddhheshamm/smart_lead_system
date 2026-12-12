<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/vue";
import { Icon } from "@iconify/vue";
import { useAuthStore } from "@/store/auth";
import { useErrorMessage } from "@/composables/useErrorMessage";

// Shown only when the user belongs to more than one organization
const auth = useAuthStore();
const router = useRouter();
const { notify } = useErrorMessage();
const switching = ref(false);

const select = async (id: string) => {
  if (switching.value || id === auth.organizationId) return;
  switching.value = true;
  try {
    await auth.switchOrganization(id);
    router.push({ name: "dashboard" });
  } catch (e) {
    notify(e);
  } finally {
    switching.value = false;
  }
};
</script>

<template>
  <Menu v-if="auth.organizations.length > 1" as="div" class="relative">
    <MenuButton
        class="h-10 max-w-[14rem] inline-flex items-center gap-2 rounded-lg border border-line bg-white px-3 text-sm font-medium text-heading hover:bg-gray-200 disabled:opacity-60"
        :disabled="switching"
        :aria-label="$t('navbar.switchOrganization')"
    >
      <Icon icon="lucide:building-2" class="w-4 h-4 shrink-0" aria-hidden="true" />
      <span class="truncate" dir="auto">{{ auth.organization?.name }}</span>
      <Icon icon="lucide:chevrons-up-down" class="w-4 h-4 shrink-0 text-neural-300" aria-hidden="true" />
    </MenuButton>
    <MenuItems class="absolute z-30 mt-2 start-0 w-64 rounded-xl border border-line bg-white shadow-lg py-1 focus:outline-none">
      <p class="px-3 py-2 text-xs font-semibold text-neural-300">{{ $t("navbar.organizations") }}</p>
      <MenuItem v-for="o in auth.organizations" :key="o.organization.id" v-slot="{ active }">
        <button
            type="button"
            class="w-full flex items-center justify-between gap-2 px-3 py-2 text-sm text-start"
            :class="active ? 'bg-gray-200' : ''"
            @click="select(o.organization.id)"
        >
          <span class="min-w-0">
            <span class="block truncate text-heading" dir="auto">{{ o.organization.name }}</span>
            <span class="block text-xs text-neural-300">{{ $t(`roles.${o.role}`) }}</span>
          </span>
          <Icon v-if="o.organization.id === auth.organizationId" icon="lucide:check" class="w-4 h-4 text-primary-700" :aria-label="$t('navbar.current')" />
        </button>
      </MenuItem>
    </MenuItems>
  </Menu>
  <span v-else-if="auth.organization" class="hidden sm:inline-flex items-center gap-2 text-sm font-medium text-heading max-w-[14rem]">
    <Icon icon="lucide:building-2" class="w-4 h-4 shrink-0 text-neural-300" aria-hidden="true" />
    <span class="truncate" dir="auto">{{ auth.organization.name }}</span>
  </span>
</template>
