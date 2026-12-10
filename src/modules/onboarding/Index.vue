<script setup lang="ts">
import { computed, ref } from "vue";
import { useForm } from "vee-validate";
import { useRouter } from "vue-router";
import FormField from "@/components/form/FormField.vue";
import MainButton from "@/components/buttons/MainButton.vue";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useErrorMessage } from "@/composables/useErrorMessage";
import { useAuthStore } from "@/store/auth";
import { organizationService } from "@/services/api";
import { organizationSchema } from "@/modules/auth/schemas";
import { TIMEZONES } from "@/constants/options";

// Workspace setup after sign-up. create_organization makes the caller the owner, seeds the
// default pipeline stages and lead sources (in the chosen language) and starts a 14-day trial.
const { t, locale } = useLocaleSettings();
const { message } = useErrorMessage();
const auth = useAuthStore();
const router = useRouter();

const { handleSubmit, isSubmitting } = useForm({
  validationSchema: computed(() => organizationSchema(t)),
  initialValues: { name: "", locale: locale.value, timezone: "Africa/Cairo" },
});
const error = ref("");

const localeOptions = [
  { id: "ar", name: "العربية" },
  { id: "en", name: "English" },
];
const timezoneOptions = TIMEZONES.map((tz) => ({ id: tz, name: tz }));

const onSubmit = handleSubmit(async (v) => {
  error.value = "";
  try {
    const org = await organizationService.create({ name: v.name, locale: v.locale as "en" | "ar", timezone: v.timezone });
    await auth.refreshOrganizations(org.id);
    router.replace({ name: "dashboard" });
  } catch (e) {
    error.value = message(e);
  }
});
</script>

<template>
  <div>
    <h1 class="text-2xl mb-1">{{ t("onboarding.title") }}</h1>
    <p class="text-sm text-neural-300 mb-6">{{ t("onboarding.subtitle") }}</p>

    <form novalidate @submit.prevent="onSubmit">
      <FormField name="name" :label="t('fields.organizationName')" :placeholder="t('onboarding.namePlaceholder')" autocomplete="organization" required />
      <FormField name="locale" type="select" :label="t('fields.defaultLanguage')" :options="localeOptions" :hint="t('onboarding.languageHint')" required />
      <FormField name="timezone" type="select" :label="t('fields.timezone')" :options="timezoneOptions" required />

      <ul class="mb-5 rounded-lg bg-gray-200 px-4 py-3 text-xs text-neural-400 flex flex-col gap-1.5">
        <li>• {{ t("onboarding.includes.stages") }}</li>
        <li>• {{ t("onboarding.includes.sources") }}</li>
        <li>• {{ t("onboarding.includes.trial") }}</li>
      </ul>

      <p v-if="error" class="mb-4 rounded-lg bg-danger/10 text-[#B91C1C] text-sm px-3 py-2" role="alert">{{ error }}</p>
      <MainButton type="submit" text="onboarding.submit" :loading="isSubmitting" class="w-full" />
    </form>

    <div class="mt-6 pt-5 border-t border-line text-sm text-neural-300 flex flex-col gap-3">
      <p>{{ t("onboarding.invited") }}</p>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <router-link v-if="auth.hasOrganization" :to="{ name: 'dashboard' }" class="font-medium text-primary-700 hover:underline">{{ t("buttons.backToDashboard") }}</router-link>
        <button type="button" class="font-medium text-danger hover:underline" @click="auth.signOut()">{{ t("navbar.logout") }}</button>
      </div>
    </div>
  </div>
</template>
