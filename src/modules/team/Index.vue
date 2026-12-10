<script setup lang="ts">
import { computed, ref } from "vue";
import { Icon } from "@iconify/vue";
import { useQuery, useQueryClient } from "@tanstack/vue-query";
import { toast } from "vue3-toastify";
import MainButton from "@/components/buttons/MainButton.vue";
import MainModal from "@/components/UI/modals/MainModal.vue";
import ConfirmDialog from "@/components/UI/modals/ConfirmDialog.vue";
import UserAvatar from "@/components/UI/UserAvatar.vue";
import StatusBadge from "@/components/UI/StatusBadge.vue";
import StateBlock from "@/components/feedback/StateBlock.vue";
import SkeletonRows from "@/components/feedback/SkeletonRows.vue";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useAuthorization } from "@/composables/useAuthorization";
import { useErrorMessage } from "@/composables/useErrorMessage";
import { useMembers, useOrgId } from "@/composables/useLookups";
import { useAuthStore } from "@/store/auth";
import { P, manageableRoles, invitableRoles } from "@/config/permissions";
import { invitationService, memberService } from "@/services/api";
import { ORGANIZATION_ROLES, type Invitation, type Member, type OrganizationRole } from "@/types/domain";
import { formatDate, fromNow } from "@/utils";
import InviteForm from "@/modules/team/components/InviteForm.vue";
import DeactivateDialog from "@/modules/team/components/DeactivateDialog.vue";

const { t } = useLocaleSettings();
const { can, canDo, canWrite } = useAuthorization();
const { notify } = useErrorMessage();
const auth = useAuthStore();
const orgId = useOrgId();
const queryClient = useQueryClient();

const membersQuery = useMembers();
const statusFilter = ref<"active" | "all">("active");
const visibleMembers = computed(() =>
    membersQuery.members.value
        .filter((m) => statusFilter.value === "all" || m.status !== "deactivated")
        .sort((a, b) => ORGANIZATION_ROLES.indexOf(a.role) - ORGANIZATION_ROLES.indexOf(b.role)),
);

const invitations = useQuery({
  queryKey: computed(() => ["invitations", orgId.value]),
  queryFn: () => invitationService.list(orgId.value),
  enabled: computed(() => !!orgId.value && can(P.invitationsView)),
});
const pendingInvitations = computed(() => (invitations.data.value ?? []).filter((i) => i.status === "pending"));

const canInvite = computed(() => canWrite.value && invitableRoles(auth.role).length > 0);
const manageable = computed(() => manageableRoles(auth.role));
// Never offer actions on yourself; the backend also guards the last owner
const canManage = (m: Member) => canWrite.value && m.user_id !== auth.userId && manageable.value.includes(m.role);

const showInvite = ref(false);

/* role change (owner only) */
const roleTarget = ref<Member | null>(null);
const newRole = ref<OrganizationRole>("agent");
const showRole = ref(false);
const openRole = (m: Member) => {
  roleTarget.value = m;
  newRole.value = m.role;
  showRole.value = true;
};
const saveRole = async () => {
  await memberService.changeRole(orgId.value, roleTarget.value!.user_id, newRole.value);
  queryClient.invalidateQueries({ queryKey: ["members", orgId.value] });
  toast.success(t("team.roleChanged"));
};

/* deactivate / reactivate */
const deactivateTarget = ref<Member | null>(null);
const showDeactivate = ref(false);
const openDeactivate = (m: Member) => {
  deactivateTarget.value = m;
  showDeactivate.value = true;
};
const busy = ref<string | null>(null);
const reactivate = async (m: Member) => {
  busy.value = m.user_id;
  try {
    await memberService.reactivate(orgId.value, m.user_id);
    queryClient.invalidateQueries({ queryKey: ["members", orgId.value] });
    toast.success(t("team.reactivated"));
  } catch (e) {
    notify(e);
  } finally {
    busy.value = null;
  }
};

/* revoke invitation */
const revokeTarget = ref<Invitation | null>(null);
const showRevoke = ref(false);
const openRevoke = (i: Invitation) => {
  revokeTarget.value = i;
  showRevoke.value = true;
};
const revoke = async () => {
  await invitationService.revoke(revokeTarget.value!.id);
  queryClient.invalidateQueries({ queryKey: ["invitations", orgId.value] });
  toast.success(t("team.revoked"));
};

const statusTone = (s: string) => (s === "active" ? "success" : s === "deactivated" ? "neutral" : "warn") as "success" | "neutral" | "warn";
</script>

<template>
  <div class="flex flex-col gap-4">
    <MainModal v-model:visible="showInvite" header-title="team.inviteTitle" width="32rem">
      <InviteForm v-if="showInvite" @close="showInvite = false" />
    </MainModal>
    <DeactivateDialog v-model:visible="showDeactivate" :member="deactivateTarget" />
    <ConfirmDialog
        v-model:visible="showRole"
        :title="t('team.changeRoleTitle', { name: roleTarget?.profile?.full_name || t('team.unnamed') })"
        :message="t('team.changeRoleBody')"
        confirm-text="buttons.save"
        :confirm-disabled="newRole === roleTarget?.role"
        :action="saveRole"
    >
      <fieldset>
        <legend class="sr-only">{{ t("fields.role") }}</legend>
        <label v-for="r in manageable" :key="r" class="flex items-start gap-3 p-2 rounded-lg hover:bg-gray-200/60 cursor-pointer">
          <input v-model="newRole" type="radio" name="role" :value="r" class="mt-1" />
          <span>
            <span class="block text-sm font-medium">{{ t(`roles.${r}`) }}</span>
            <span class="block text-xs text-neural-400">{{ t(`team.roleHelp.${r}`) }}</span>
          </span>
        </label>
      </fieldset>
    </ConfirmDialog>
    <ConfirmDialog
        v-model:visible="showRevoke"
        :title="t('team.revokeTitle')"
        :message="t('team.revokeBody', { email: revokeTarget?.email ?? '' })"
        confirm-text="team.revoke"
        danger
        :action="revoke"
    />

    <section class="card p-4 sm:p-5">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 class="font-semibold text-heading">{{ t("team.members") }}</h2>
          <p class="text-sm text-neural-400">{{ t("team.membersHelp") }}</p>
        </div>
        <div class="flex items-center gap-2">
          <select v-model="statusFilter" class="field-control w-44" :aria-label="t('fields.status')">
            <option value="active">{{ t("team.filter.current") }}</option>
            <option value="all">{{ t("team.filter.all") }}</option>
          </select>
          <MainButton v-if="canInvite" text="team.invite" is-add-btn @action="showInvite = true" />
        </div>
      </div>

      <SkeletonRows v-if="membersQuery.isPending.value" :rows="4" />
      <StateBlock v-else-if="membersQuery.isError.value" kind="error" :error="membersQuery.error.value" @retry="membersQuery.refetch()" />
      <ul v-else class="divide-y divide-line">
        <li v-for="m in visibleMembers" :key="m.id" class="flex flex-wrap items-center gap-3 py-3">
          <UserAvatar :name="m.profile?.full_name" size="md" />
          <div class="min-w-0 flex-1">
            <p class="font-medium truncate">
              {{ m.profile?.full_name || t("team.unnamed") }}
              <span v-if="m.user_id === auth.userId" class="text-xs text-neural-400">({{ t("team.you") }})</span>
            </p>
            <p class="text-xs text-neural-400">
              <span v-if="m.profile?.phone" dir="ltr">{{ m.profile.phone }} · </span>{{ t("team.joined", { when: fromNow(m.created_at) }) }}
            </p>
          </div>
          <StatusBadge :value="m.role" :label="t(`roles.${m.role}`)" tone="info" />
          <StatusBadge :value="m.status" :label="t(`memberStatuses.${m.status}`)" :tone="statusTone(m.status)" />
          <div v-if="canManage(m)" class="flex gap-2 ms-auto sm:ms-0">
            <template v-if="m.status === 'active'">
              <button v-if="can(P.changeRole)" type="button" class="details-btn-light" @click="openRole(m)">{{ t("team.changeRole") }}</button>
              <button type="button" class="details-btn-danger" @click="openDeactivate(m)">{{ t("team.deactivate") }}</button>
            </template>
            <button v-else-if="m.status === 'deactivated'" type="button" class="details-btn-light" :disabled="busy === m.user_id" @click="reactivate(m)">
              {{ t("team.reactivate") }}
            </button>
          </div>
        </li>
      </ul>
    </section>

    <section v-if="can(P.invitationsView)" class="card p-4 sm:p-5">
      <h2 class="font-semibold text-heading mb-4">{{ t("team.pendingInvitations") }}</h2>
      <SkeletonRows v-if="invitations.isPending.value" :rows="2" />
      <StateBlock v-else-if="invitations.isError.value" kind="error" compact :error="invitations.error.value" @retry="invitations.refetch()" />
      <p v-else-if="!pendingInvitations.length" class="text-sm text-neural-400">{{ t("team.noInvitations") }}</p>
      <ul v-else class="divide-y divide-line">
        <li v-for="i in pendingInvitations" :key="i.id" class="flex flex-wrap items-center gap-3 py-3">
          <Icon class="w-4 h-4 shrink-0 text-neural-400" icon="lucide:mail" aria-hidden="true" />
          <div class="min-w-0 flex-1">
            <p class="font-medium truncate" dir="ltr">{{ i.email }}</p>
            <p class="text-xs text-neural-400">{{ t("team.inviteExpires", { date: formatDate(i.expires_at) }) }}</p>
          </div>
          <StatusBadge :value="i.role" :label="t(`roles.${i.role}`)" tone="info" />
          <button v-if="canDo(P.inviteAgent) && invitableRoles(auth.role).includes(i.role)" type="button" class="details-btn-danger" @click="openRevoke(i)">
            {{ t("team.revoke") }}
          </button>
        </li>
      </ul>
    </section>
  </div>
</template>
