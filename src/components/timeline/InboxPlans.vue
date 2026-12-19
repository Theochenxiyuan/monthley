<script setup lang="ts">
import SecondaryButton from '@/volt/SecondaryButton.vue';
import { Inbox, Plus, Sparkles } from '@lucide/vue';
import { useI18n } from 'vue-i18n';
import { useTimelineStore } from '@/stores/timeline';
import { useDialogStore } from '@/stores/dialog';
import PlanList from './PlanList.vue';
defineProps<{ busy: boolean; mobile?: boolean }>();
defineEmits<{ schedule: [] }>();
const timeline = useTimelineStore();
const dialog = useDialogStore();
const { t } = useI18n();
</script>
<template>
  <PlanList class="inbox-list">
    <button class="empty" @click="dialog.open({ isUnscheduled: true })">
      <Inbox />{{ t('journal.later') }}
    </button>
  </PlanList>
  <div v-if="mobile" class="inbox-actions">
    <SecondaryButton outlined @click="dialog.open({ isUnscheduled: true })">
      <Plus />{{ t('common.add') }}
    </SecondaryButton>
    <SecondaryButton
      class="btn soft"
      :disabled="busy || !timeline.unscheduledEntries.length"
      :loading="busy"
      @click="$emit('schedule')"
    >
      <Sparkles />{{ t('unscheduled.aiSchedule') }}
    </SecondaryButton>
  </div>
</template>
<style scoped>
.inbox-list {
  flex: 1;
  overflow-y: auto;
  overscroll-behavior: contain;
}
.empty {
  width: 100%;
  height: 100%;
  min-height: 104px;
  font-size: 13px;
  color: var(--muted);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  flex-direction: column;
}
.empty > svg {
  width: 32px;
  height: 32px;
  stroke-width: 1.25;
  color: var(--accent);
}
.empty span {
  color: var(--accent);
}
.inbox-actions {
  display: flex;
  justify-content: center;
  gap: 8px;
  padding-top: 12px;
  flex-wrap: wrap;
}
.inbox-actions .soft {
  flex: 1;
}
</style>
