<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { Icon } from "@iconify/vue";
import MainButton from "@/components/buttons/MainButton.vue";
import SkeletonRows from "@/components/feedback/SkeletonRows.vue";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useErrorMessage } from "@/composables/useErrorMessage";
import { useAuthStore } from "@/store/auth";
import { invitationService } from "@/services/api";
import { formatDate } from "@/utils";
import type { InvitationPreview } from "@/types/domain";

// Backend link: {APP_URL}/invite/accept?token=<64 hex>. The invitee must be signed in with the
// invited e-mail: preview_invitation reports whether it matches, accept_invitation enforces it.
const { t } = useLocaleSettings();
const { message } = useErrorMessage();
const auth = useAuthStore();
const route = useRoute();
const router = useRouter();

const token = computed(() => (typeof route.query.token === "string" && /^[0-9a-f]{64}$/i.test(route.query.token) ? route.query.token : ""));
const here = computed(() => route.fullPath);

const loading = ref(true);
const preview = ref<InvitationPreview | null>(null);
const error = ref("");
const accepting = ref(false);

onMounted(async () => {
  if (!token.value) {
    error.value = t("errors.INVITATION_INVALID");
    loading.value = false;
    return;
  }
  if (!auth.isAuthenticated) {
    loading.value = false;
    return;
  }
  try {
    preview.value = await invitationService.preview(token.value);
  } catch (e) {
    error.value = message(e);
  } finally {
    loading.value = false;
  }
});

const accept = async () => {
  accepting.value = true;
  error.value = "";
  try {
    const res = await invitationService.accept(token.value);
    await auth.refreshOrganizations(res.organization_id);
    router.replace({ name: "dashboard" });
  } catch (e) {
    error.value = message(e);
  } finally {
    accepting.value = false;
  }
};

const switchAccount = async () => {
  await auth.signOut();
  router.replace({ name: "login", query: { redirect: here.value } });
};
</script>

<template>
  <div>
    <div class="w-12 h-12 rounded-xl bg-primary-50 text-primary-700 flex items-center justify-center mb-4">
      <Icon icon="lucide:mail-open" class="w-6 h-6" aria-hidden="true" />
    </div>
    <h1 class="text-2xl mb-1">{{ t("auth.invite.title") }}</h1>

    <SkeletonRows v-if="loading" :rows="3" class="mt-6" />

    <template v-else-if="!auth.isAuthenticated && token">
      <p class="text-sm text-neural-300 mb-6">{{ t("auth.invite.signInFirst") }}</p>
      <div class="flex flex-col gap-3">
        <router-link :to="{ name: 'login', query: { redirect: here } }" class="h-10 rounded-lg bg-primary-700 text-[#fff] text-sm font-medium flex items-center justify-center hover:bg-primary-600">
          {{ t("auth.login.submit") }}
        </router-link>
        <router-link :to="{ name: 'register', query: { redirect: here } }" class="details-btn-outline flex items-center justify-center">
          {{ t("auth.invite.createAccount") }}
        </router-link>
      </div>
    </template>

    <template v-else-if="preview">
      <p class="text-sm text-neural-300 mb-5">{{ t("auth.invite.subtitle") }}</p>
      <dl class="rounded-lg border border-line divide-y divide-line text-sm mb-5">
        <div class="flex justify-between gap-4 px-4 py-3">
          <dt class="text-neural-300">{{ t("fields.organization") }}</dt>
          <dd class="font-medium text-heading text-end" dir="auto">{{ preview.organization_name }}</dd>
        </div>
        <div class="flex justify-between gap-4 px-4 py-3">
          <dt class="text-neural-300">{{ t("fields.role") }}</dt>
          <dd class="font-medium text-heading">{{ t(`roles.${preview.role}`) }}</dd>
        </div>
        <div class="flex justify-between gap-4 px-4 py-3">
          <dt class="text-neural-300">{{ t("fields.expiresAt") }}</dt>
          <dd class="text-heading">{{ formatDate(preview.expires_at) }}</dd>
        </div>
      </dl>

      <div v-if="!preview.email_matches" class="rounded-lg bg-warning/15 text-[#92400E] text-sm px-3 py-3 mb-4" role="alert">
        {{ t("auth.invite.emailMismatch", { email: auth.email }) }}
        <button type="button" class="block mt-2 font-medium underline" @click="switchAccount">{{ t("auth.invite.switchAccount") }}</button>
      </div>

      <p v-if="error" class="mb-4 rounded-lg bg-danger/10 text-[#B91C1C] text-sm px-3 py-2" role="alert">{{ error }}</p>
      <MainButton text="auth.invite.accept" :loading="accepting" :disabled="!preview.email_matches" class="w-full" @action="accept" />
    </template>

    <template v-else>
      <p class="mt-4 rounded-lg bg-danger/10 text-[#B91C1C] text-sm px-3 py-3" role="alert">{{ error || t("errors.INVITATION_INVALID") }}</p>
      <p class="mt-3 text-sm text-neural-300">{{ t("auth.invite.askForNew") }}</p>
      <router-link :to="{ name: auth.isAuthenticated ? 'dashboard' : 'login' }" class="mt-6 block text-sm text-center font-medium text-primary-700 hover:underline">
        {{ auth.isAuthenticated ? t("buttons.backToDashboard") : t("auth.backToLogin") }}
      </router-link>
    </template>
  </div>
</template>
