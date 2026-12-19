<script setup lang="ts">
import SecondaryButton from '@/volt/SecondaryButton.vue';
import Button from '@/volt/Button.vue';
import Textarea from '@/volt/Textarea.vue';
import Modal from './ui/Modal.vue';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useSettingsStore } from '@/stores/settings';

const props = defineProps<{
  modelValue: boolean;
  loading?: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
  (e: 'confirm'): void;
}>();

const { t } = useI18n();
const settingsStore = useSettingsStore();

const visible = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val),
});

const userInstruction = computed({
  get: () => settingsStore.autoSchedulePrompt,
  set: (val) => {
    settingsStore.autoSchedulePrompt = val;
  },
});

function handleConfirm() {
  emit('confirm');
}
</script>

<template>
  <Modal v-model="visible" :title="t('autoSchedule.preConfirmTitle')">
    <div class="auto-schedule-prompt">
      <p class="prompt-message">{{ t('autoSchedule.preConfirmMessage') }}</p>

      <div class="prompt-section">
        <div class="prompt-section-title">{{ t('autoSchedule.sendTitle') }}</div>
        <div class="prompt-section-body">{{ t('autoSchedule.sendDescription') }}</div>
      </div>

      <div class="prompt-section">
        <div class="prompt-section-title">{{ t('autoSchedule.notSendTitle') }}</div>
        <div class="prompt-section-body">{{ t('autoSchedule.notSendDescription') }}</div>
      </div>

      <div class="prompt-field">
        <div class="prompt-field-label">{{ t('autoSchedule.userInstructionLabel') }}</div>
        <Textarea
          class="field"
          :aria-label="t('autoSchedule.userInstructionLabel')"
          v-model="userInstruction"
          :rows="4"
          maxlength="300"
          :placeholder="t('autoSchedule.userInstructionPlaceholder')"
        />
      </div>
    </div>

    <template #footer>
      <SecondaryButton outlined @click="visible = false">{{
        t('autoSchedule.cancel')
      }}</SecondaryButton>
      <Button :disabled="loading" :loading="loading" @click="handleConfirm">
        {{ t('autoSchedule.start') }}
      </Button>
    </template>
  </Modal>
</template>

<style scoped>
.auto-schedule-prompt {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.prompt-message {
  margin: 0;
  color: var(--text);
  line-height: 1.6;
}

.prompt-section {
  padding: 10px 12px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--wash);
}

.prompt-section-title,
.prompt-field-label {
  color: var(--ink);
  font-size: 0.85rem;
  font-weight: 700;
}

.prompt-section-body {
  margin-top: 4px;
  color: var(--muted);
  font-size: 0.82rem;
  line-height: 1.5;
}

.prompt-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
</style>
