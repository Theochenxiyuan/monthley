<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { ChevronLeft, ChevronRight } from '@lucide/vue';
import DatePicker from '@/volt/DatePicker.vue';
const { t, locale } = useI18n();
const month = defineModel<Date | null>({ required: true });
defineProps<{ disabled: boolean }>();
const min = new Date(1900, 0, 1);
const max = new Date(9999, 11, 31);
function shift(offset: number) {
  const date = month.value ?? new Date();
  const next = new Date(date.getFullYear(), date.getMonth() + offset, 1);
  if (next >= min && next <= max) month.value = next;
}
</script>
<template>
  <div class="between picker" :class="{ disabled }">
    <button
      type="button"
      class="icon-btn"
      :disabled="disabled || (month !== null && month <= min)"
      :aria-label="t('entry.previousMonth')"
      @click="shift(-1)"
    >
      <ChevronLeft />
    </button>
    <DatePicker
      v-model="month"
      view="month"
      show-icon
      icon-display="input"
      :min-date="min"
      :max-date="max"
      :date-format="locale === 'zh-CN' ? 'yy年m月' : 'MM yy'"
      :manual-input="false"
      :disabled="disabled"
      :aria-label="t('entry.date')"
      class="choose-month"
    />
    <button
      type="button"
      class="icon-btn"
      :disabled="disabled || (month?.getFullYear() === 9999 && month.getMonth() === 11)"
      :aria-label="t('entry.nextMonth')"
      @click="shift(1)"
    >
      <ChevronRight />
    </button>
  </div>
</template>
<style scoped>
.choose-month {
  flex: 1;
  min-width: 0;
}
.choose-month :deep(input) {
  text-align: center;
  cursor: pointer;
}
.picker {
  transition: opacity 180ms var(--ease-out-expo);
}
.disabled {
  opacity: 0.55;
}
</style>
