<script setup lang="ts">
import { computed, ref } from "vue";
import { useForm } from "vee-validate";
import { useRoute, useRouter } from "vue-router";
import FormField from "@/components/form/FormField.vue";
import PasswordField from "@/components/form/PasswordField.vue";
import MainButton from "@/components/buttons/MainButton.vue";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useErrorMessage } from "@/composables/useErrorMessage";
import { useAuthStore } from "@/store/auth";
import { authService } from "@/services/api";
import { safeRedirect } from "@/app/router/guards";
import { registerSchema } from "@/modules/auth/schemas";

// Step 1 of 2: the account. Step 2 (the organization) is /onboarding, unless the user arrived
// from an invitation link, in which case they go back to it to join that organization.
const { t, locale } = useLocaleSettings();
const { message } = useErrorMessage();
const auth = useAuthStore();
const route = useRoute();
const router = useRouter();

const { handleSubmit, isSubmitting } = useForm({
  validationSchema: computed(() => registerSchema(t)),
  initialValues: { fullName: "", email: "", password: "", confirmPassword: "" },
});
const error = ref("");
const redirect = computed(() => safeRedirect(route.query.redirect));

const onSubmit = handleSubmit(async (v) => {
  error.value = "";
  try {
    const { user, needsConfirmation } = await authService.signUp({
      email: v.email,
      password: v.password,
      fullName: v.fullName,
      locale: locale.value,
      redirectTo: `${window.location.origin}${redirect.value ?? "/login"}`,
    });
    if (needsConfirmation || !user) {
      router.replace({ name: "login", query: { registered: "1", ...(redirect.value ? { redirect: redirect.value } : {}) } });
      return;
    }
    await auth.startSession(user);
    router.replace(redirect.value ?? { name: "onboarding" });
  } catch (e) {
    error.value = message(e);
  }
});
</script>

<template>
  <form novalidate @submit.prevent="onSubmit">
    <h1 class="text-2xl mb-1">{{ t("auth.register.title") }}</h1>
    <p class="text-sm text-neural-300 mb-6">{{ t("auth.register.subtitle") }}</p>

    <FormField name="fullName" :label="t('fields.fullName')" autocomplete="name" required />
    <FormField name="email" type="email" :label="t('fields.email')" autocomplete="email" inputmode="email" dir="ltr" required />
    <PasswordField name="password" :label="t('fields.password')" autocomplete="new-password" :hint="t('auth.passwordHint')" />
    <PasswordField name="confirmPassword" :label="t('fields.confirmPassword')" autocomplete="new-password" />

    <p v-if="error" class="mb-4 rounded-lg bg-danger/10 text-[#B91C1C] text-sm px-3 py-2" role="alert">{{ error }}</p>

    <MainButton type="submit" text="auth.register.submit" :loading="isSubmitting" class="w-full" />

    <p class="mt-6 text-sm text-center text-neural-300">
      {{ t("auth.register.haveAccount") }}
      <router-link :to="{ name: 'login', query: redirect ? { redirect } : {} }" class="font-medium text-primary-700 hover:underline">{{ t("auth.register.login") }}</router-link>
    </p>
  </form>
</template>
