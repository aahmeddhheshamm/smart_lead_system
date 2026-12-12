<script setup lang="ts">
import { computed } from "vue";
import { Icon } from "@iconify/vue";
import { telUrl, whatsappUrl } from "@/utils/phone";
import type { Lead } from "@/types/domain";

// Call / WhatsApp / note / follow-up. WhatsApp uses the backend-normalised number only.
const props = withDefaults(defineProps<{ lead: Pick<Lead, "phone" | "phone_normalized">; canEdit?: boolean; compact?: boolean }>(), {
  canEdit: false,
  compact: false,
});
const emit = defineEmits<{ (e: "note"): void; (e: "followUp"): void }>();

const tel = computed(() => telUrl(props.lead.phone));
const wa = computed(() => whatsappUrl(props.lead.phone_normalized));

const base = "inline-flex items-center justify-center gap-2 rounded-lg border border-line bg-white text-sm font-medium text-heading hover:bg-gray-200";
const size = computed(() => (props.compact ? "h-9 w-9" : "h-10 px-3"));
</script>

<template>
  <div class="flex flex-wrap items-center gap-2">
    <a v-if="tel" :href="tel" :class="[base, size]" :aria-label="$t('leads.actions.call')">
      <Icon icon="lucide:phone" class="w-4 h-4 text-primary-700" aria-hidden="true" />
      <span v-if="!compact">{{ $t("leads.actions.call") }}</span>
    </a>
    <a v-if="wa" :href="wa" target="_blank" rel="noopener noreferrer" :class="[base, size]" :aria-label="$t('leads.actions.whatsapp')">
      <Icon icon="lucide:message-circle" class="w-4 h-4 text-success" aria-hidden="true" />
      <span v-if="!compact">{{ $t("leads.actions.whatsapp") }}</span>
    </a>
    <template v-if="canEdit">
      <button type="button" :class="[base, size]" :aria-label="$t('leads.actions.addNote')" @click="emit('note')">
        <Icon icon="lucide:sticky-note" class="w-4 h-4 text-warning" aria-hidden="true" />
        <span v-if="!compact">{{ $t("leads.actions.addNote") }}</span>
      </button>
      <button type="button" :class="[base, size]" :aria-label="$t('leads.actions.followUp')" @click="emit('followUp')">
        <Icon icon="lucide:calendar-plus" class="w-4 h-4 text-primary-700" aria-hidden="true" />
        <span v-if="!compact">{{ $t("leads.actions.followUp") }}</span>
      </button>
    </template>
  </div>
</template>
