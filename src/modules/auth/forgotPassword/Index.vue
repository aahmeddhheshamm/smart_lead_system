<script setup lang="ts">
import { computed, ref } from "vue";
import { useForm } from "vee-validate";
import FormField from "@/components/form/FormField.vue";
import MainButton from "@/components/buttons/MainButton.vue";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useErrorMessage } from "@/composables/useErrorMessage";
import { authService } from "@/services/api";
import { forgotSchema } from "@/modules/auth/schemas";

const { t } = useLocaleSettings();
const { message } = useErrorMessage();
const { handleSubmit, isSubmitting } = useForm({ validationSchema: computed(() => forgotSchema(t)), initialValues: { email: "" } });
const sent = ref(false);
const error = ref("");

const onSubmit = handleSubmit(async (v) => {
  error.value = "";
  try {
    await authService.requestPasswordReset(v.email);
    // same message whether or not the address has an account (no account enumeration)
    sent.value = true;
  } catch (e) {
    error.value = message(e);
  }
});
</script>

<template>
  <div>
    <h1 class="text-2xl mb-1">{{ t("auth.forgot.title") }}</h1>
    <p class="text-sm text-neural-300 mb-6">{{ t("auth.forgot.subtitle") }}</p>

    <p v-if="sent" class="mb-6 rounded-lg bg-success/10 text-[#15803D] text-sm px-3 py-3" role="status">{{ t("auth.forgot.sent") }}</p>

    <form v-else novalidate @submit.prevent="onSubmit">
      <FormField name="email" type="email" :label="t('fields.email')" autocomplete="email" inputmode="email" dir="ltr" required />
      <p v-if="error" class="mb-4 rounded-lg bg-danger/10 text-[#B91C1C] text-sm px-3 py-2" role="alert">{{ error }}</p>
      <MainButton type="submit" text="auth.forgot.submit" :loading="isSubmitting" class="w-full" />
    </form>

    <p class="mt-6 text-sm text-center">
      <router-link :to="{ name: 'login' }" class="font-medium text-primary-700 hover:underline">{{ t("auth.backToLogin") }}</router-link>
    </p>
  </div>
</template>
