<script setup lang="ts">
import { computed, ref } from "vue";
import { useForm } from "vee-validate";
import { toast } from "vue3-toastify";
import MainButton from "@/components/buttons/MainButton.vue";
import FormField from "@/components/form/FormField.vue";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useErrorMessage } from "@/composables/useErrorMessage";
import { useAuthStore } from "@/store/auth";
import { organizationService } from "@/services/api";
import { organizationSchema } from "@/modules/auth/schemas";
import { TIMEZONES } from "@/constants/options";
import type { Locale } from "@/types/domain";

// Owner only (organizations UPDATE policy). The slug is not shown: nothing in V1 uses it.
const { t } = useLocaleSettings();
const { message } = useErrorMessage();
const auth = useAuthStore();

const localeOptions = [
  { id: "en", name: "English" },
  { id: "ar", name: "العربية" },
];
const timezoneOptions = computed(() => {
  const current = auth.organization?.timezone;
  const list: string[] = [...TIMEZONES];
  if (current && !list.includes(current)) list.unshift(current);
  return list.map((tz) => ({ id: tz, name: tz }));
});

const { handleSubmit, isSubmitting } = useForm({
  validationSchema: organizationSchema(t),
  initialValues: {
    name: auth.organization?.name ?? "",
    locale: (auth.organization?.default_locale as Locale) ?? "en",
    timezone: auth.organization?.timezone ?? "Africa/Cairo",
  },
});

const error = ref("");
const onSubmit = handleSubmit(async (v) => {
  error.value = "";
  try {
    const id = auth.organizationId!;
    await organizationService.update(id, { name: v.name.trim(), default_locale: v.locale, timezone: v.timezone });
    // Reload the organization list and timezone used to display dates
    await auth.refreshOrganizations(id);
    toast.success(t("messages.saved"));
  } catch (e) {
    error.value = message(e);
  }
});
</script>

<template>
  <form class="flex flex-col gap-4 max-w-xl" novalidate @submit.prevent="onSubmit">
    <div>
      <h2 class="font-semibold text-heading">{{ t("settings.organization.title") }}</h2>
      <p class="text-sm text-neural-400">{{ t("settings.organization.help") }}</p>
    </div>
    <FormField name="name" :label="t('fields.organizationName')" required />
    <div class="grid sm:grid-cols-2 gap-4">
      <FormField name="locale" type="select" :label="t('fields.defaultLanguage')" :options="localeOptions" required />
      <FormField name="timezone" type="select" :label="t('fields.timezone')" :options="timezoneOptions" required :hint="t('settings.organization.timezoneHint')" />
    </div>
    <p v-if="error" class="text-sm text-danger" role="alert">{{ error }}</p>
    <div><MainButton type="submit" text="buttons.save" :loading="isSubmitting" /></div>
  </form>
</template>
