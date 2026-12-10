<script setup lang="ts">
import { computed, ref } from "vue";
import { useQuery, useQueryClient } from "@tanstack/vue-query";
import { toast } from "vue3-toastify";
import MainButton from "@/components/buttons/MainButton.vue";
import ConfirmDialog from "@/components/UI/modals/ConfirmDialog.vue";
import SkeletonRows from "@/components/feedback/SkeletonRows.vue";
import StateBlock from "@/components/feedback/StateBlock.vue";
import { useLocaleSettings } from "@/composables/useLocaleSettings";
import { useErrorMessage } from "@/composables/useErrorMessage";
import { useAuthorization } from "@/composables/useAuthorization";
import { useMembers } from "@/composables/useLookups";
import { useAuthStore } from "@/store/auth";
import { P } from "@/config/permissions";
import { noteService } from "@/services/api";
import type { Note } from "@/types/domain";
import { formatDate, fromNow } from "@/utils";

// Notes are plain text, rendered with text interpolation only (never v-html).
// Authors edit their own notes; owners/managers may also delete others' notes.
const props = defineProps<{ leadId: string; canAdd: boolean }>();
const { t } = useLocaleSettings();
const { message } = useErrorMessage();
const { can, canWrite } = useAuthorization();
const auth = useAuthStore();
const { memberName } = useMembers();
const queryClient = useQueryClient();

const { data, isPending, isError, error, refetch } = useQuery({
  queryKey: computed(() => ["leads", props.leadId, "notes"]),
  queryFn: () => noteService.forLead(props.leadId),
});
const notes = computed<Note[]>(() => data.value ?? []);

const textarea = ref<HTMLTextAreaElement | null>(null);
const draft = ref("");
const saving = ref(false);
const formError = ref("");
const editingId = ref<string | null>(null);
const editDraft = ref("");
const deleting = ref<Note | null>(null);
const showDelete = ref(false);
const removeNote = async () => {
  if (deleting.value) await noteService.remove(deleting.value.id);
};

const refresh = () => {
  queryClient.invalidateQueries({ queryKey: ["leads", props.leadId] });
  queryClient.invalidateQueries({ queryKey: ["activities"] });
};

const add = async () => {
  if (!draft.value.trim() || saving.value) return;
  saving.value = true;
  formError.value = "";
  try {
    await noteService.create(auth.organizationId!, props.leadId, draft.value);
    draft.value = "";
    toast.success(t("notes.added"));
    refresh();
  } catch (e) {
    formError.value = message(e);
  } finally {
    saving.value = false;
  }
};

const saveEdit = async (note: Note) => {
  if (!editDraft.value.trim()) return;
  try {
    await noteService.update(note.id, editDraft.value);
    editingId.value = null;
    refresh();
  } catch (e) {
    toast.error(message(e));
  }
};

const canEditNote = (n: Note) => canWrite.value && n.author_id === auth.userId;
const canDeleteNote = (n: Note) => canWrite.value && (n.author_id === auth.userId || can(P.notesDeleteAny));

defineExpose({ focus: () => textarea.value?.focus() });
</script>

<template>
  <div>
    <ConfirmDialog
        v-model:visible="showDelete"
        :title="t('notes.deleteTitle')"
        :message="t('notes.deleteBody')"
        confirm-text="buttons.delete"
        danger
        :action="removeNote"
        @done="refresh"
    />

    <form v-if="canAdd" class="mb-4" @submit.prevent="add">
      <label for="note-input" class="sr-only">{{ t("notes.add") }}</label>
      <textarea
          id="note-input"
          ref="textarea"
          v-model="draft"
          rows="3"
          maxlength="5000"
          dir="auto"
          class="field-control"
          :placeholder="t('notes.placeholder')"
          @keydown.ctrl.enter="add"
          @keydown.meta.enter="add"
      />
      <p v-if="formError" class="mt-1 text-xs text-danger" role="alert">{{ formError }}</p>
      <div class="flex justify-end mt-2">
        <MainButton type="submit" text="notes.add" :loading="saving" :disabled="!draft.trim()" class="!h-9" />
      </div>
    </form>

    <SkeletonRows v-if="isPending" :rows="2" height="h-16" />
    <StateBlock v-else-if="isError" kind="error" compact :error="error" @retry="refetch()" />
    <p v-else-if="!notes.length" class="text-sm text-neural-300 py-2">{{ t("notes.empty") }}</p>
    <ul v-else class="flex flex-col gap-3">
      <li v-for="n in notes" :key="n.id" class="rounded-lg bg-gray-300 border border-line p-3">
        <div v-if="editingId === n.id">
          <label :for="`edit-${n.id}`" class="sr-only">{{ t("buttons.edit") }}</label>
          <textarea :id="`edit-${n.id}`" v-model="editDraft" rows="3" maxlength="5000" dir="auto" class="field-control" />
          <div class="flex justify-end gap-2 mt-2">
            <button type="button" class="h-8 px-3 rounded-lg border border-line text-xs" @click="editingId = null">{{ t("buttons.cancel") }}</button>
            <button type="button" class="h-8 px-3 rounded-lg bg-primary-700 text-[#fff] text-xs font-medium" @click="saveEdit(n)">{{ t("buttons.save") }}</button>
          </div>
        </div>
        <p v-else class="text-sm text-heading whitespace-pre-line break-words" dir="auto">{{ n.body }}</p>
        <div class="flex items-center justify-between gap-2 mt-2">
          <p class="text-xs text-neural-300">
            <span dir="auto">{{ memberName(n.author_id) }}</span> · <span :title="formatDate(n.created_at)">{{ fromNow(n.created_at) }}</span>
            <span v-if="n.updated_at !== n.created_at"> · {{ t("notes.edited") }}</span>
          </p>
          <div v-if="editingId !== n.id" class="flex gap-3 text-xs">
            <button v-if="canEditNote(n)" type="button" class="font-medium text-primary-700 hover:underline" @click="editingId = n.id; editDraft = n.body">{{ t("buttons.edit") }}</button>
            <button v-if="canDeleteNote(n)" type="button" class="font-medium text-danger hover:underline" @click="deleting = n; showDelete = true">{{ t("buttons.delete") }}</button>
          </div>
        </div>
      </li>
    </ul>
  </div>
</template>
