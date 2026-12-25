<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import Select from '@/volt/Select.vue';
import InputText from '@/volt/InputText.vue';
import SelectButton from '@/volt/SelectButton.vue';
import ToggleSwitch from '@/volt/ToggleSwitch.vue';
import Button from '@/volt/Button.vue';
import SecondaryButton from '@/volt/SecondaryButton.vue';
import { useDialogStore } from '@/stores/dialog';
import { useTimelineStore } from '@/stores/timeline';
import { entryTypes, entryStatuses } from '@/types/models';
import Modal from './ui/Modal.vue';
import MonthPicker from './timeline/MonthPicker.vue';

const { t } = useI18n();
const dialogStore = useDialogStore();
const timelineStore = useTimelineStore();
const { visible, formData } = storeToRefs(dialogStore);
const error = shallowRef(false);
const title = computed(() =>
  dialogStore.isEditing
    ? t('common.edit') + t('punctuation.space.betweenWords') + t('common.entry')
    : t('timeline.addEntry'),
);
watch(visible, () => {
  error.value = false;
});
const typeOptions = computed(() =>
  entryTypes.map((value) => ({ value, label: t('entry.types.' + value) })),
);
const statusOptions = computed(() =>
  entryStatuses.map((value) => ({ value, label: t('entry.statuses.' + value) })),
);
function save() {
  const { type, status, name, month, isUnscheduled } = formData.value;
  if (!name.trim() || !type || (!isUnscheduled && !month)) {
    error.value = true;
    return;
  }
  const data = { name: name.trim(), type, status };
  const { id, monthYear: previous } = dialogStore.entryToEdit;
  if (isUnscheduled) {
    if (id) {
      if (previous) timelineStore.moveMonthEntryToUnscheduled(id, previous);
      timelineStore.updateUnscheduledEntry({ ...data, id });
    } else timelineStore.addUnscheduledEntry(data);
  } else if (month) {
    const target = { year: month.getFullYear(), month: month.getMonth() + 1 };

    if (id) {
      if (!previous) timelineStore.moveUnscheduledToMonth(id, target);
      else if (previous.month !== target.month || previous.year !== target.year)
        timelineStore.moveBetweenMonth(id, previous, target);
      timelineStore.updateEntry(target, { ...data, id });
    } else timelineStore.addEntry(target, data);
  }
  dialogStore.close();
}
</script>
<template>
  <Modal
    :model-value="visible"
    :title="title"
    width="480px"
    @update:model-value="!$event && dialogStore.close()"
  >
    <form id="edit-plan" class="stack" @submit.prevent="save" @input="error = false">
      <div class="type-name">
        <Select
          v-model="formData.type"
          :options="typeOptions"
          option-label="label"
          option-value="value"
          :aria-label="t('entry.category')"
          :placeholder="t('entry.categoryPlaceholder')"
          :invalid="error && !formData.type"
          @update:model-value="error = false"
        />
        <InputText
          v-model="formData.name"
          autofocus
          :aria-label="t('entry.name')"
          :placeholder="t('entry.namePlaceholder')"
          :invalid="error && !formData.name.trim()"
          autocomplete="off"
        />
      </div>
      <label class="between later" :class="{ selected: formData.isUnscheduled }">
        <span
          >{{ t('entry.unscheduled') }}<small>{{ t('entry.unscheduledHint') }}</small></span
        >
        <ToggleSwitch v-model="formData.isUnscheduled" :aria-label="t('entry.unscheduled')" />
      </label>
      <MonthPicker v-model="formData.month" :disabled="formData.isUnscheduled" />
      <SelectButton
        v-model="formData.status"
        :options="statusOptions"
        option-label="label"
        option-value="value"
        :allow-empty="false"
        :aria-label="t('entry.status')"
      />
      <p v-if="error" role="alert" class="error small">{{ t('entry.validationError') }}</p>
    </form>
    <template #footer>
      <SecondaryButton :label="t('common.cancel')" @click="dialogStore.close" />
      <Button :label="t('common.save')" type="submit" form="edit-plan" />
    </template>
  </Modal>
</template>
<style scoped>
.type-name {
  display: grid;
  grid-template-columns: minmax(90px, 28%) 1fr;
  gap: 10px;
}
.type-name > * {
  min-width: 0;
}
.later {
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 12px 14px;
  cursor: pointer;
  font-size: 14px;
  transition:
    border-color 180ms var(--ease-out-expo),
    background-color 180ms var(--ease-out-expo);
}
.later.selected {
  border-color: var(--accent);
  background: var(--accent-soft);
}
.later small {
  display: block;
  color: var(--muted);
  font-size: 12px;
  margin-top: 3px;
}
</style>
