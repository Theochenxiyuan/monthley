<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { ChevronDown, Plus, Clock3 } from '@lucide/vue';
import { AnimatePresence, motion } from 'motion-v';
import { entryTypes, type EntryType, type TimelineMonth } from '@/types/models';
import { useSettingsStore } from '@/stores/settings';
import { useDialogStore } from '@/stores/dialog';
import { useFiltersStore } from '@/stores/filters';
import { formatMonth, isCurrentMonth } from '@/utils/dateFormatter';
import { crispSpring, iconPress } from '@/utils/motion';
import Collapsible from './ui/Collapsible.vue';
import MonthTitle from './timeline/MonthTitle.vue';
import { entryIcons } from './ui/entryIcons';
import PlanList from './timeline/PlanList.vue';

const props = defineProps<{ month: TimelineMonth; highlight?: string }>();
const { t } = useI18n();
const settings = useSettingsStore();
const filters = useFiltersStore();
const dialog = useDialogStore();
const current = computed(() => isCurrentMonth(props.month));
const date = computed(() => new Date(props.month.year, props.month.month - 1, 1));
const past = computed(() => !current.value && date.value.getTime() < Date.now());
const total = computed(() => props.month.entries.length);
const done = computed(() => props.month.entries.filter((e) => e.status === 'completed').length);
const late = computed(() => past.value && done.value < total.value);
const canCollapse = computed(() => !current.value && total.value > 0 && !filters.isActive);
const defaultOpen = computed(
  () =>
    settings.expandAll ||
    late.value ||
    (!past.value && props.month.entries.some((e) => e.status !== 'not_started')),
);
const manual = shallowRef(defaultOpen.value || current.value || !total.value);
const expanded = computed(() => !canCollapse.value || !!props.highlight || manual.value);
watch(
  () => settings.expandAll,
  () => {
    manual.value = defaultOpen.value;
  },
);
watch(
  () => props.month.entries,
  () => {
    if (defaultOpen.value || !total.value) manual.value = true;
  },
  { deep: true },
);
const progressSummary = computed(() => {
  if (done.value === total.value) return t('journal.finished', { count: total.value }, total.value);
  if (!done.value && !past.value) return t('journal.total', { count: total.value }, total.value);
  return t('journal.track', { done: done.value, total: total.value });
});
const summary = computed(() =>
  entryTypes
    .map((type) => {
      const count = props.month.entries.filter((e) => e.type === type).length;
      return count ? t('entry.shortTypes.' + type) + ' ' + count : '';
    })
    .filter(Boolean)
    .join(' · '),
);
function add(type?: EntryType) {
  dialog.open({ month: date.value, type });
}
</script>
<template>
  <section class="month" :class="{ current, past }" :aria-label="formatMonth(month)">
    <div v-if="current" class="month-heading" aria-current="date">
      <h2><MonthTitle :date="date" current /></h2>
      <div v-if="total" class="progress" :title="summary">
        {{ t('journal.track', { done, total }) }}
        <span class="track"><i :style="{ width: (done / total) * 100 + '%' }" /></span>
      </div>
    </div>
    <div v-else class="month-heading">
      <button
        class="fold"
        :disabled="!canCollapse"
        :aria-expanded="expanded"
        :title="summary"
        @click="manual = !expanded"
      >
        <MonthTitle :date="date" />
        <Clock3 v-if="late" class="late" :aria-label="t('monthCard.incompletePlans')" />
        <span v-if="total" class="progress">{{ progressSummary }}</span>
        <ChevronDown v-if="canCollapse" class="chevron" :class="{ up: expanded }" />
      </button>
      <AnimatePresence>
        <motion.button
          v-if="!expanded"
          class="icon-btn"
          :aria-label="t('timeline.addEntry')"
          :initial="{ opacity: 0, scale: 0.82 }"
          :animate="{ opacity: 1, scale: 1 }"
          :exit="{ opacity: 0, scale: 0.82 }"
          :transition="crispSpring"
          :while-press="iconPress"
          @click="add()"
        >
          <Plus />
        </motion.button>
      </AnimatePresence>
    </div>
    <Collapsible :open="expanded">
      <div class="month-body">
        <PlanList :month="month" :late="late" :highlight="highlight">
          <div v-if="current" class="empty-month">
            <h3>{{ t('journal.empty') }}</h3>
            <div class="types">
              <button v-for="type in entryTypes" :key="type" :data-kind="type" @click="add(type)">
                <span class="kind"><component :is="entryIcons[type]" /></span
                >{{ t('entry.types.' + type) }}
              </button>
            </div>
          </div>
          <p v-else class="muted small">{{ t('monthCard.emptyMonth') }}</p>
          <button v-if="!current" class="btn quiet empty-add" @click="add()">
            <Plus />{{ t('timeline.addEntry') }}
          </button>
          <template #add="{ list }">
            <button
              type="button"
              :class="list ? 'add-row btn quiet' : 'add-tag icon-btn'"
              :aria-label="t('timeline.addEntry')"
              :title="list ? undefined : t('timeline.addEntry')"
              @click="add()"
            >
              <Plus /><span v-if="list">{{ t('timeline.addEntry') }}</span>
            </button>
          </template>
        </PlanList>
      </div>
    </Collapsible>
  </section>
</template>
<style scoped>
.month {
  --axis: 21px;
  --heading: 58px;
  position: relative;
  margin-left: var(--axis);
  scroll-margin-top: 80px;
}
.month + .month {
  border-top: 1px solid var(--rule);
}
.month.current {
  --heading: 84px;
}
.month::before,
.month::after {
  content: '';
  position: absolute;
  left: calc(-1 * var(--axis));
  pointer-events: none;
}
.month::before {
  top: -1px;
  bottom: 0;
  border-left: 1px solid var(--line);
}
.month:first-child::before {
  top: calc(var(--heading) / 2);
}
.month:last-child::before {
  bottom: auto;
  height: calc(var(--heading) / 2);
}
.month:only-child::before {
  display: none;
}
.month::after {
  top: calc(var(--heading) / 2);
  width: 10px;
  height: 10px;
  transform: translate(-45%, -50%);
  border: 2px solid var(--dot);
  border-radius: 50%;
  background: var(--paper);
  box-shadow: 0 0 0 3px var(--paper);
  transition:
    background-color 220ms var(--ease-out-expo),
    border-color 220ms var(--ease-out-expo),
    box-shadow 220ms var(--ease-out-expo);
}
.past::after {
  background: var(--dot);
}
.current::after {
  background: var(--accent);
  border-color: var(--accent);
  box-shadow: 0 0 0 5px var(--accent-soft);
}
.month-heading,
.fold,
.progress {
  display: flex;
  align-items: center;
  gap: 9px;
}
.month-heading {
  min-height: var(--heading);
  justify-content: space-between;
}
.fold {
  min-height: var(--heading);
  flex: 1;
  text-align: left;
  transition: color 160ms var(--ease-out-expo);
}
.fold:disabled {
  cursor: default;
  opacity: 1;
}
.fold:hover:not(:disabled) {
  color: var(--accent);
}
.fold svg {
  width: 16px;
  color: var(--muted);
}
.fold .chevron {
  transition:
    transform 220ms var(--ease-out-expo),
    color 160ms var(--ease-out-expo);
}
.fold .up {
  transform: rotate(180deg);
}
.fold .late {
  color: var(--amber);
}
.progress {
  margin-left: auto;
  color: var(--muted);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
.track {
  height: 4px;
  width: 52px;
  border-radius: 6px;
  background: var(--rule);
  overflow: hidden;
}
.track i {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--accent);
  transition: width 360ms var(--ease-out-expo);
}
.month-body {
  padding-bottom: 14px;
}
.add-tag {
  width: 37px;
  min-height: 37px;
  color: var(--accent);
}
.add-row,
.empty-add {
  color: var(--accent);
  font-size: 13px;
  padding: 8px 6px;
  margin: 6px 0 0 -6px;
  gap: 4px;
}
.empty-month {
  padding: 16px 0 28px;
  text-align: center;
}
.empty-month h3 {
  font-size: 17px;
}
.types {
  display: grid;
  max-width: 370px;
  margin: 16px auto 0;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
}
.types button {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 10px 0;
  border-radius: 10px;
  font-size: 14px;
  transition:
    background-color 160ms var(--ease-out-expo),
    transform 140ms var(--ease-out-expo);
}
.types button:active {
  transform: scale(0.95);
}
.types button:hover {
  background: var(--wash);
}
.types .kind {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  transition: transform 200ms var(--ease-out-expo);
}
@media (hover: hover) {
  .types button:hover .kind {
    transform: translateY(-2px);
  }
}
.types svg {
  width: 21px;
  height: 21px;
}
@media (max-width: 540px) {
  .month {
    --axis: 16px;
    --heading: 54px;
  }
  .month.current {
    --heading: 74px;
  }
  .month-heading,
  .fold {
    gap: 5px;
  }
  .track {
    width: 36px;
  }
}
@media (max-width: 370px) {
  .track {
    display: none;
  }
}
</style>
