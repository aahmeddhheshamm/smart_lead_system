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
import { safeRedirect } from "@/app/router/guards";
import { loginSchema } from "@/modules/auth/schemas";

const { t } = useLocaleSettings();
const { message } = useErrorMessage();
const auth = useAuthStore();
const route = useRoute();
const router = useRouter();

const { handleSubmit, isSubmitting } = useForm({
  validationSchema: computed(() => loginSchema(t)),
  initialValues: { email: "", password: "" },
});
const error = ref("");

const onSubmit = handleSubmit(async (v) => {
  error.value = "";
  try {
    await auth.signIn(v.email, v.password);
    router.replace(safeRedirect(route.query.redirect) ?? { name: auth.hasOrganization ? "dashboard" : "onboarding" });
  } catch (e) {
    error.value = message(e);
  }
});
</script>

<template>
  <form novalidate @submit.prevent="onSubmit">
    <h1 class="text-2xl mb-1">{{ t("auth.login.title") }}</h1>
    <p class="text-sm text-neural-300 mb-6">{{ t("auth.login.subtitle") }}</p>

    <p v-if="route.query.reset === '1'" class="mb-4 rounded-lg bg-success/10 text-[#15803D] text-sm px-3 py-2" role="status">{{ t("auth.reset.done") }}</p>
    <p v-if="route.query.registered === '1'" class="mb-4 rounded-lg bg-primary-50 text-primary-600 text-sm px-3 py-2" role="status">{{ t("auth.register.checkEmail") }}</p>

    <FormField name="email" type="email" :label="t('fields.email')" autocomplete="email" inputmode="email" dir="ltr" required />
    <PasswordField name="password" :label="t('fields.password')" autocomplete="current-password" />

    <div class="flex justify-end -mt-2 mb-5">
      <router-link :to="{ name: 'forgotPassword' }" class="text-sm font-medium text-primary-700 hover:underline">{{ t("auth.login.forgot") }}</router-link>
    </div>

    <p v-if="error" class="mb-4 rounded-lg bg-danger/10 text-[#B91C1C] text-sm px-3 py-2" role="alert">{{ error }}</p>

    <MainButton type="submit" text="auth.login.submit" :loading="isSubmitting" class="w-full" />

    <p class="mt-6 text-sm text-center text-neural-300">
      {{ t("auth.login.noAccount") }}
      <router-link :to="{ name: 'register', query: route.query.redirect ? { redirect: route.query.redirect } : {} }" class="font-medium text-primary-700 hover:underline">{{ t("auth.login.register") }}</router-link>
    </p>
  </form>
</template>
