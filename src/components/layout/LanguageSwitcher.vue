<script setup lang="ts">
import { Icon } from "@iconify/vue";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useAuthStore } from "@/store/auth";
import type { Locale } from "@/types/domain";

// Toggles the interface language and saves it to the user's profile when signed in.
// Only the UI changes: lead names, notes and property details are shown as entered.
withDefaults(defineProps<{ compact?: boolean }>(), { compact: false });

const { locale, changeLocale, t } = useLocaleSettings();
const auth = useAuthStore();

const toggle = async () => {
  const next: Locale = locale.value === "ar" ? "en" : "ar";
  changeLocale(next);
  if (auth.isAuthenticated) {
    // the local choice already applied; a failed save only means it is not synced across devices
    auth.updateProfile({ preferred_locale: next }).catch(() => undefined);
  }
};
</script>

<template>
  <button
      type="button"
      class="h-10 inline-flex items-center gap-2 rounded-lg border border-line bg-white px-3 text-sm font-medium text-heading hover:bg-gray-200"
      :aria-label="t('navbar.switchLanguage')"
      :lang="locale === 'ar' ? 'en' : 'ar'"
      @click="toggle"
  >
    <Icon icon="lucide:languages" class="w-4 h-4" aria-hidden="true" />
    <span v-if="!compact">{{ locale === "ar" ? "English" : "العربية" }}</span>
  </button>
</template>
