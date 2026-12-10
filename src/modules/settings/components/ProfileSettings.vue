<script setup lang="ts">
import { ref } from "vue";
import { useForm } from "vee-validate";
import * as yup from "yup";
import { toast } from "vue3-toastify";
import MainButton from "@/components/buttons/MainButton.vue";
import FormField from "@/components/form/FormField.vue";
import PasswordField from "@/components/form/PasswordField.vue";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useErrorMessage } from "@/composables/useErrorMessage";
import { useAuthStore } from "@/store/auth";
import { authService } from "@/services/api";
import { passwordRule } from "@/modules/auth/schemas";
import { applyLocale } from "@/plugins/i18n";
import type { Locale } from "@/types/domain";

const { t } = useLocaleSettings();
const { message } = useErrorMessage();
const auth = useAuthStore();

const localeOptions = [
  { id: "en", name: "English" },
  { id: "ar", name: "العربية" },
];

/* profile */
const profileForm = useForm({
  validationSchema: yup.object({
    full_name: yup.string().trim().required(t("validation.required")).max(120, t("validation.maxLength", { max: 120 })),
    phone: yup.string().trim().max(32, t("validation.maxLength", { max: 32 })).nullable(),
    preferred_locale: yup.string().oneOf(["en", "ar"]).required(t("validation.required")),
  }),
  initialValues: {
    full_name: auth.profile?.full_name ?? "",
    phone: auth.profile?.phone ?? "",
    preferred_locale: (auth.profile?.preferred_locale as Locale) ?? "en",
  },
});
const profileError = ref("");
const saveProfile = profileForm.handleSubmit(async (v) => {
  profileError.value = "";
  try {
    await auth.updateProfile({ full_name: v.full_name.trim(), phone: v.phone?.trim() || null, preferred_locale: v.preferred_locale as Locale });
    applyLocale(v.preferred_locale as Locale);
    toast.success(t("messages.saved"));
  } catch (e) {
    profileError.value = message(e);
  }
});

/* password */
const passwordForm = useForm({
  validationSchema: yup.object({
    password: passwordRule(t),
    confirm: yup.string().required(t("validation.required")).oneOf([yup.ref("password")], t("validation.passwordMatch")),
  }),
  initialValues: { password: "", confirm: "" },
});
const passwordError = ref("");
const savePassword = passwordForm.handleSubmit(async (v) => {
  passwordError.value = "";
  try {
    await authService.updatePassword(v.password);
    passwordForm.resetForm();
    toast.success(t("settings.profile.passwordChanged"));
  } catch (e) {
    passwordError.value = message(e);
  }
});
</script>

<template>
  <div class="grid lg:grid-cols-2 gap-8">
    <form class="flex flex-col gap-4" novalidate @submit.prevent="saveProfile">
      <div>
        <h2 class="font-semibold text-heading">{{ t("settings.profile.title") }}</h2>
        <p class="text-sm text-neural-400">{{ t("settings.profile.help") }}</p>
      </div>
      <div>
        <span class="field-label">{{ t("fields.email") }}</span>
        <p class="text-sm" dir="ltr">{{ auth.email }}</p>
      </div>
      <FormField name="full_name" :label="t('fields.fullName')" required autocomplete="name" />
      <FormField name="phone" type="tel" :label="t('fields.phone')" autocomplete="tel" />
      <FormField name="preferred_locale" type="select" :label="t('fields.language')" :options="localeOptions" required />
      <p v-if="profileError" class="text-sm text-danger" role="alert">{{ profileError }}</p>
      <div><MainButton type="submit" text="buttons.save" :loading="profileForm.isSubmitting.value" /></div>
    </form>

    <form class="flex flex-col gap-4" novalidate @submit.prevent="savePassword">
      <div>
        <h2 class="font-semibold text-heading">{{ t("settings.profile.passwordTitle") }}</h2>
        <p class="text-sm text-neural-400">{{ t("auth.passwordRule") }}</p>
      </div>
      <PasswordField name="password" :label="t('fields.newPassword')" autocomplete="new-password" />
      <PasswordField name="confirm" :label="t('fields.confirmPassword')" autocomplete="new-password" />
      <p v-if="passwordError" class="text-sm text-danger" role="alert">{{ passwordError }}</p>
      <div><MainButton type="submit" text="settings.profile.changePassword" :loading="passwordForm.isSubmitting.value" /></div>
    </form>
  </div>
</template>
