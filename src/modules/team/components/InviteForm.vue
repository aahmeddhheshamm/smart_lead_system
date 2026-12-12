<script setup lang="ts">
import { computed, ref } from "vue";
import { useForm } from "vee-validate";
import * as yup from "yup";
import { useQueryClient } from "@tanstack/vue-query";
import MainButton from "@/components/buttons/MainButton.vue";
import FormField from "@/components/form/FormField.vue";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useErrorMessage } from "@/composables/useErrorMessage";
import { useAuthStore } from "@/store/auth";
import { invitableRoles } from "@/config/permissions";
import { invitationService } from "@/services/api";
import type { InviteResult, Locale } from "@/types/domain";
import { formatDate } from "@/utils";

const emit = defineEmits<{ (e: "close"): void }>();

const { t, locale } = useLocaleSettings();
const { message } = useErrorMessage();
const auth = useAuthStore();
const queryClient = useQueryClient();

const roles = computed(() => invitableRoles(auth.role));
const roleOptions = computed(() => roles.value.map((r) => ({ id: r, name: t(`roles.${r}`) })));
const localeOptions = computed(() => [
  { id: "en", name: "English" },
  { id: "ar", name: "العربية" },
]);

const { handleSubmit, isSubmitting } = useForm({
  validationSchema: yup.object({
    email: yup.string().trim().required(t("validation.required")).email(t("validation.email")).max(254, t("validation.maxLength", { max: 254 })),
    role: yup.string().required(t("validation.required")).oneOf(roles.value, t("validation.invalid")),
    locale: yup.string().required(t("validation.required")).oneOf(["en", "ar"]),
  }),
  initialValues: { email: "", role: roles.value[roles.value.length - 1] ?? "agent", locale: locale.value },
});

const error = ref("");
// Shown only after the Edge Function confirms the invitation exists
const result = ref<InviteResult | null>(null);
const copied = ref(false);

const onSubmit = handleSubmit(async (v) => {
  error.value = "";
  try {
    result.value = await invitationService.invite({
      organizationId: auth.organizationId!,
      email: v.email,
      role: v.role as "manager" | "agent",
      locale: v.locale as Locale,
    });
    queryClient.invalidateQueries({ queryKey: ["invitations", auth.organizationId] });
  } catch (e) {
    error.value = message(e);
  }
});

const copy = async () => {
  if (!result.value) return;
  try {
    await navigator.clipboard.writeText(result.value.accept_url);
    copied.value = true;
  } catch {
    copied.value = false;
  }
};
</script>

<template>
  <div v-if="result" class="flex flex-col gap-4">
    <div class="rounded-lg border p-4 text-sm" :class="result.email_sent ? 'border-success/40 bg-success/5' : 'border-warning/40 bg-warning/5'" role="status">
      <p class="font-medium text-heading">
        {{ result.email_sent ? t("team.inviteSent", { email: result.email }) : t("team.inviteCreatedNoEmail", { email: result.email }) }}
      </p>
      <p class="text-neural-400 mt-1">{{ t("team.inviteExpires", { date: formatDate(result.expires_at) }) }}</p>
    </div>
    <div>
      <label class="field-label" for="invite-link">{{ t("team.inviteLink") }}</label>
      <div class="flex gap-2">
        <input id="invite-link" class="field-control font-mono text-xs" dir="ltr" readonly :value="result.accept_url" @focus="($event.target as HTMLInputElement).select()" />
        <button type="button" class="details-btn-light shrink-0" @click="copy">{{ copied ? t("buttons.copied") : t("buttons.copy") }}</button>
      </div>
      <p class="text-xs text-neural-400 mt-1">{{ t("team.inviteLinkHint") }}</p>
    </div>
    <div class="flex justify-end gap-3">
      <button type="button" class="details-btn-light" @click="result = null">{{ t("team.inviteAnother") }}</button>
      <MainButton text="buttons.done" @action="emit('close')" />
    </div>
  </div>

  <form v-else class="flex flex-col gap-4" novalidate @submit.prevent="onSubmit">
    <FormField name="email" type="email" :label="t('fields.email')" required autocomplete="off" />
    <div class="grid sm:grid-cols-2 gap-4">
      <FormField name="role" type="select" :label="t('fields.role')" :options="roleOptions" required />
      <FormField name="locale" type="select" :label="t('team.inviteLanguage')" :options="localeOptions" required />
    </div>
    <p class="text-xs text-neural-400">{{ t("team.inviteHelp") }}</p>
    <p v-if="error" class="text-sm text-danger" role="alert">{{ error }}</p>
    <div class="flex justify-end gap-3">
      <button type="button" class="details-btn-light" @click="emit('close')">{{ t("buttons.cancel") }}</button>
      <MainButton type="submit" text="team.sendInvite" :loading="isSubmitting" />
    </div>
  </form>
</template>
