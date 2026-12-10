<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useForm } from "vee-validate";
import { useRouter } from "vue-router";
import PasswordField from "@/components/form/PasswordField.vue";
import MainButton from "@/components/buttons/MainButton.vue";
import SkeletonRows from "@/components/feedback/SkeletonRows.vue";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useErrorMessage } from "@/composables/useErrorMessage";
import { useAuthStore } from "@/store/auth";
import { authService } from "@/services/api";
import { resetSchema } from "@/modules/auth/schemas";

// The e-mailed recovery link signs the user in (supabase-js exchanges the code in the URL);
// this page then sets the new password. Without that session the link was invalid or expired.
const { t } = useLocaleSettings();
const { message } = useErrorMessage();
const auth = useAuthStore();
const router = useRouter();

const checking = ref(true);
const hasSession = ref(false);
const error = ref("");

onMounted(async () => {
  try {
    hasSession.value = !!(await authService.getSession());
  } finally {
    checking.value = false;
  }
});

const { handleSubmit, isSubmitting } = useForm({
  validationSchema: computed(() => resetSchema(t)),
  initialValues: { password: "", confirmPassword: "" },
});

const onSubmit = handleSubmit(async (v) => {
  error.value = "";
  try {
    await authService.updatePassword(v.password);
    // sign out everywhere on this device so the new password is used from now on
    await authService.signOut();
    auth.clearClientState();
    router.replace({ name: "login", query: { reset: "1" } });
  } catch (e) {
    error.value = message(e);
  }
});
</script>

<template>
  <div>
    <h1 class="text-2xl mb-1">{{ t("auth.reset.title") }}</h1>
    <p class="text-sm text-neural-300 mb-6">{{ t("auth.reset.subtitle") }}</p>

    <SkeletonRows v-if="checking" :rows="2" />

    <div v-else-if="!hasSession" class="rounded-lg bg-warning/15 text-[#92400E] text-sm px-3 py-3" role="alert">
      {{ t("auth.reset.invalidLink") }}
      <router-link :to="{ name: 'forgotPassword' }" class="block mt-2 font-medium underline">{{ t("auth.reset.requestNew") }}</router-link>
    </div>

    <form v-else novalidate @submit.prevent="onSubmit">
      <PasswordField name="password" :label="t('fields.newPassword')" autocomplete="new-password" :hint="t('auth.passwordHint')" />
      <PasswordField name="confirmPassword" :label="t('fields.confirmPassword')" autocomplete="new-password" />
      <p v-if="error" class="mb-4 rounded-lg bg-danger/10 text-[#B91C1C] text-sm px-3 py-2" role="alert">{{ error }}</p>
      <MainButton type="submit" text="auth.reset.submit" :loading="isSubmitting" class="w-full" />
    </form>
  </div>
</template>
