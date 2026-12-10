<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useQueryClient } from "@tanstack/vue-query";
import { toast } from "vue3-toastify";
import ConfirmDialog from "@/components/UI/modals/ConfirmDialog.vue";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useMembers } from "@/composables/useLookups";
import { useAuthStore } from "@/store/auth";
import { AppError, memberService } from "@/services/api";
import type { Member } from "@/types/domain";

// deactivate_member refuses (VALIDATION_ERROR, details {"leads":n,"open_tasks":n}) while the member
// still owns work and no reassignee is given; we then ask who should take it over and retry.
const props = defineProps<{ member: Member | null }>();
const visible = defineModel<boolean>("visible", { default: false });

const { t } = useLocaleSettings();
const auth = useAuthStore();
const queryClient = useQueryClient();
const { active, memberName } = useMembers();

const reassignTo = ref("");
const pendingWork = ref<{ leads: number; open_tasks: number } | null>(null);
watch(visible, (v) => {
  if (v) {
    reassignTo.value = "";
    pendingWork.value = null;
  }
});

const candidates = computed(() => active.value.filter((m) => m.user_id !== props.member?.user_id));
const name = computed(() => memberName(props.member?.user_id ?? null));

const action = async () => {
  if (!props.member) return;
  try {
    const res = await memberService.deactivate(auth.organizationId!, props.member.user_id, reassignTo.value || null);
    queryClient.invalidateQueries({ queryKey: ["members", auth.organizationId] });
    queryClient.invalidateQueries({ queryKey: ["leads"] });
    queryClient.invalidateQueries({ queryKey: ["tasks"] });
    toast.success(t("team.deactivated", { name: name.value }));
    return res;
  } catch (e) {
    if (e instanceof AppError && e.code === "VALIDATION_ERROR") {
      const work = e.detailsJson<{ leads: number; open_tasks: number }>();
      if (work && (work.leads || work.open_tasks)) {
        pendingWork.value = work;
        throw new AppError("VALIDATION_ERROR", "reassign_required");
      }
    }
    throw e;
  }
};
</script>

<template>
  <ConfirmDialog
      v-model:visible="visible"
      :title="t('team.deactivateTitle', { name })"
      :message="t('team.deactivateBody')"
      confirm-text="team.deactivate"
      danger
      :confirm-disabled="!!pendingWork && !reassignTo"
      :action="action"
  >
    <p v-if="pendingWork" class="text-sm text-heading rounded-lg border border-warning/40 bg-warning/10 p-3">
      {{ t("team.hasWork", { leads: pendingWork.leads, tasks: pendingWork.open_tasks }) }}
    </p>
    <div>
      <label class="field-label" for="reassign-to">{{ t("team.reassignTo") }}</label>
      <select id="reassign-to" v-model="reassignTo" class="field-control">
        <option value="">{{ pendingWork ? t("team.chooseMember") : t("team.noReassign") }}</option>
        <option v-for="m in candidates" :key="m.user_id" :value="m.user_id">{{ memberName(m.user_id) }} · {{ t(`roles.${m.role}`) }}</option>
      </select>
    </div>
  </ConfirmDialog>
</template>
