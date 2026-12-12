<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";
import { Icon } from "@iconify/vue";
import BrandLogo from "@/components/UI/BrandLogo.vue";
import LanguageSwitcher from "@/components/layout/LanguageSwitcher.vue";
import OrgSwitcher from "@/components/layout/OrgSwitcher.vue";
import UserMenu from "@/components/layout/UserMenu.vue";
import NotificationBell from "@/components/layout/NotificationBell.vue";
import AppBanners from "@/components/layout/AppBanners.vue";
import { useNavigation } from "@/composables/useNavigation";

const route = useRoute();
const { items, mobileItems } = useNavigation();

const isActive = (name: string) => route.matched.some((r) => r.name === name) || (name === "leads" && route.name === "leadDetails");
const pageTitle = computed(() => (route.meta.titleKey as string | undefined) ?? "app.name");
</script>

<template>
  <div class="min-h-screen bg-dashboardBg">
    <a href="#main" class="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-50 focus:bg-white focus:px-3 focus:py-2 focus:rounded-lg">
      {{ $t("navbar.skipToContent") }}
    </a>

    <!-- desktop sidebar -->
    <aside class="hidden lg:flex fixed inset-y-0 start-0 w-64 flex-col bg-white border-e border-line z-20">
      <div class="h-16 flex items-center px-5 border-b border-line">
        <router-link :to="{ name: 'dashboard' }"><BrandLogo img-class="h-9" /></router-link>
      </div>
      <nav class="flex-1 overflow-y-auto p-3" :aria-label="$t('navbar.mainNavigation')">
        <ul class="flex flex-col gap-1">
          <li v-for="item in items" :key="item.key">
            <router-link
                :to="{ name: item.routeName }"
                class="flex items-center gap-3 h-10 px-3 rounded-lg text-sm font-medium transition-colors"
                :class="isActive(item.routeName) ? 'bg-primary-50 text-primary-700' : 'text-neural-400 hover:bg-gray-200 hover:text-heading'"
                :aria-current="isActive(item.routeName) ? 'page' : undefined"
            >
              <Icon :icon="item.icon" class="w-5 h-5 shrink-0" aria-hidden="true" />
              {{ $t(`nav.${item.key}`) }}
            </router-link>
          </li>
        </ul>
      </nav>
    </aside>

    <div class="lg:ps-64 flex flex-col min-h-screen">
      <header class="sticky top-0 z-10 bg-white border-b border-line">
        <div class="h-16 flex items-center justify-between gap-3 px-4 sm:px-6">
          <div class="flex items-center gap-3 min-w-0">
            <router-link :to="{ name: 'dashboard' }" class="lg:hidden"><BrandLogo variant="mark" img-class="h-8" /></router-link>
            <h1 class="text-base sm:text-lg font-semibold text-heading truncate">{{ $t(pageTitle) }}</h1>
          </div>
          <div class="flex items-center gap-2">
            <OrgSwitcher />
            <NotificationBell />
            <LanguageSwitcher class="hidden sm:inline-flex" />
            <LanguageSwitcher compact class="sm:hidden" />
            <UserMenu />
          </div>
        </div>
        <AppBanners />
      </header>

      <main id="main" tabindex="-1" class="flex-1 p-4 sm:p-6 pb-24 lg:pb-6 focus:outline-none">
        <router-view v-slot="{ Component, route: r }">
          <component :is="Component" :key="r.name" />
        </router-view>
      </main>
    </div>

    <!-- mobile bottom navigation -->
    <nav class="lg:hidden fixed bottom-0 inset-x-0 z-20 bg-white border-t border-line pb-[env(safe-area-inset-bottom)]" :aria-label="$t('navbar.mainNavigation')">
      <ul class="grid" :style="{ gridTemplateColumns: `repeat(${mobileItems.length}, minmax(0, 1fr))` }">
        <li v-for="item in mobileItems" :key="item.key">
          <router-link
              :to="{ name: item.routeName }"
              class="flex flex-col items-center justify-center gap-1 h-16 text-[11px] font-medium"
              :class="isActive(item.routeName) ? 'text-primary-700' : 'text-neural-300'"
              :aria-current="isActive(item.routeName) ? 'page' : undefined"
          >
            <Icon :icon="item.icon" class="w-5 h-5" aria-hidden="true" />
            {{ $t(`nav.${item.key}`) }}
          </router-link>
        </li>
      </ul>
    </nav>
  </div>
</template>
