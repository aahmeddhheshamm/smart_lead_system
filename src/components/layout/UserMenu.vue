<script setup lang="ts">
import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/vue";
import { Icon } from "@iconify/vue";
import UserAvatar from "@/components/UI/UserAvatar.vue";
import { useAuthStore } from "@/store/auth";

const auth = useAuthStore();
</script>

<template>
  <Menu as="div" class="relative">
    <MenuButton class="h-10 inline-flex items-center gap-2 rounded-lg ps-1 pe-2 hover:bg-gray-200" :aria-label="$t('navbar.account')">
      <UserAvatar :name="auth.displayName" size="sm" />
      <span class="hidden md:block text-start leading-tight max-w-[10rem]">
        <span class="block text-sm font-medium text-heading truncate" dir="auto">{{ auth.displayName }}</span>
        <span v-if="auth.role" class="block text-xs text-neural-300">{{ $t(`roles.${auth.role}`) }}</span>
      </span>
      <Icon icon="lucide:chevron-down" class="w-4 h-4 text-neural-300 hidden md:block" aria-hidden="true" />
    </MenuButton>
    <MenuItems class="absolute z-30 mt-2 end-0 w-56 rounded-xl border border-line bg-white shadow-lg py-1 focus:outline-none">
      <div class="px-3 py-2 border-b border-line">
        <p class="text-sm font-medium text-heading truncate" dir="auto">{{ auth.displayName }}</p>
        <p class="text-xs text-neural-300 truncate" dir="ltr">{{ auth.email }}</p>
      </div>
      <MenuItem v-slot="{ active }">
        <router-link :to="{ name: 'settings', params: { tab: 'profile' } }" class="flex items-center gap-2 px-3 py-2 text-sm text-heading" :class="active ? 'bg-gray-200' : ''">
          <Icon icon="lucide:user-round" class="w-4 h-4" aria-hidden="true" />{{ $t("navbar.profile") }}
        </router-link>
      </MenuItem>
      <MenuItem v-slot="{ active }">
        <router-link :to="{ name: 'settings' }" class="flex items-center gap-2 px-3 py-2 text-sm text-heading" :class="active ? 'bg-gray-200' : ''">
          <Icon icon="lucide:settings" class="w-4 h-4" aria-hidden="true" />{{ $t("nav.settings") }}
        </router-link>
      </MenuItem>
      <MenuItem v-slot="{ active }">
        <button type="button" class="w-full flex items-center gap-2 px-3 py-2 text-sm text-danger" :class="active ? 'bg-danger/10' : ''" @click="auth.signOut()">
          <Icon icon="lucide:log-out" class="w-4 h-4 rtl:rotate-180" aria-hidden="true" />{{ $t("navbar.logout") }}
        </button>
      </MenuItem>
    </MenuItems>
  </Menu>
</template>
