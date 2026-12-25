<script setup lang="ts">
import { nextTick, onUnmounted, shallowRef, watch } from 'vue';
import { useEventListener, useMediaQuery } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { Plus, Search, SlidersHorizontal, Inbox } from '@lucide/vue';
import { AnimatePresence, motion } from 'motion-v';
import { crispSpring } from '@/utils/motion';
import Button from '@/volt/Button.vue';
import MonthPaging from '@/components/timeline/MonthPaging.vue';
import { useTimelineStore, VISIBLE_WINDOW } from '@/stores/timeline';
import { useDialogStore } from '@/stores/dialog';
import { useFiltersStore } from '@/stores/filters';
import { useAutoSchedule } from '@/composables/useAutoSchedule';
import { formatYearMonth } from '@/utils/dateFormatter';
import MonthCard from '@/components/MonthCard.vue';
import UnscheduledPanel from '@/components/UnscheduledPanel.vue';
import InboxPlans from '@/components/timeline/InboxPlans.vue';
import FilterDialog from '@/components/timeline/FilterDialog.vue';
import SyncStatus from '@/components/layout/SyncStatus.vue';
import Modal from '@/components/ui/Modal.vue';
import EntryDialog from '@/components/EntryDialog.vue';
import SearchPanel from '@/components/SearchPanel.vue';
import AIScheduleConfirmDialog from '@/components/AIScheduleConfirmDialog.vue';
import AutoSchedulePromptDialog from '@/components/AutoSchedulePromptDialog.vue';

const { t } = useI18n();
const timeline = useTimelineStore();
const dialog = useDialogStore();
const filters = useFiltersStore();
const {
  isScheduling,
  schedulePlan,
  confirmVisible,
  promptVisible,
  requestAutoSchedule,
  performAutoSchedule,
  confirmSchedule,
} = useAutoSchedule();
const desktop = useMediaQuery('(min-width:984px)');
const wide = useMediaQuery('(min-width:880px)');
const search = shallowRef(false);
const filter = shallowRef(false);
const inbox = shallowRef(false);
const highlight = shallowRef<string>();
let timer: number | undefined;
useEventListener(document, 'keydown', (event: KeyboardEvent) => {
  if (
    (event.ctrlKey || event.metaKey) &&
    event.key.toLowerCase() === 'k' &&
    (search.value ||
      !document.querySelector(
        '[role="dialog"],[role="alertdialog"],[role="menu"],[data-pc-name="drawer"],.popup',
      ))
  ) {
    event.preventDefault();
    search.value = !search.value;
  }
});
watch([desktop, () => dialog.visible, promptVisible], ([large, editing, scheduling]) => {
  if (large || editing || scheduling) inbox.value = false;
});
onUnmounted(() => window.clearTimeout(timer));
async function reveal(id: string, year: number, month: number) {
  const index = timeline.allMonths.findIndex((m) => m.year === year && m.month === month);
  if (index < 0) return;
  const offset = index - timeline.currentMonthIndex;
  while (-offset > VISIBLE_WINDOW + timeline.visibleUp) timeline.loadMoreUp();
  while (offset > VISIBLE_WINDOW + timeline.visibleDown) timeline.loadMoreDown();
  highlight.value = id;
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    highlight.value = undefined;
  }, 2000);
  await nextTick();
  document
    .querySelector('.plan.highlight')
    ?.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
function schedule() {
  const first = confirmSchedule();
  if (first) reveal(first.entryId, first.targetYear, first.targetMonth);
}
</script>
<template>
  <header class="action-bar">
    <div class="brand">
      <svg class="mark" viewBox="0 0 30 32" aria-hidden="true">
        <rect x="3" y="2" width="25" height="28" rx="6.5" fill="var(--accent)" />
        <path
          d="M5 9H1.8M5 16H1.8M5 23H1.8"
          stroke="var(--accent)"
          stroke-width="2.1"
          stroke-linecap="round"
        />
        <path fill="#fff" d="M22.8 18.5A7 7 0 1 1 14.5 9a6.8 6.8 0 0 0 8.3 9.5Z" />
        <path fill="#ffdf64" d="M21 6q0 4 3.7 4-3.7.3-3.7 4.4Q20.5 10 17 10q3.5-.3 4-4Z" />
      </svg>
      <h1>{{ t('app.brand') }}</h1>
      <SyncStatus v-if="!wide" mobile />
    </div>
    <div class="actions">
      <button
        v-if="!desktop"
        class="icon-btn tray"
        :aria-label="t('unscheduled.title')"
        @click="inbox = true"
      >
        <Inbox />
        <AnimatePresence mode="popLayout">
          <motion.span
            v-if="timeline.unscheduledEntries.length"
            :key="timeline.unscheduledEntries.length"
            :initial="{ opacity: 0, scale: 0.6 }"
            :animate="{ opacity: 1, scale: 1 }"
            :exit="{ opacity: 0, scale: 0.6 }"
            :transition="crispSpring"
            >{{ timeline.unscheduledEntries.length }}</motion.span
          >
        </AnimatePresence>
      </button>
      <button
        class="icon-btn"
        :class="{ active: filters.isActive }"
        :aria-label="t('filters.title')"
        :title="t('filters.title')"
        @click="filter = true"
      >
        <SlidersHorizontal />
      </button>
      <button
        class="icon-btn"
        :aria-label="t('search.title')"
        :title="t('search.title') + '  Ctrl K'"
        @click="search = true"
      >
        <Search />
      </button>
      <Button :aria-label="t('timeline.addEntry')" class="add" @click="dialog.open()"
        ><Plus /><span>{{ t('common.add') }}</span></Button
      >
    </div>
  </header>
  <div class="page">
    <div class="timeline">
      <MonthPaging direction="up" />
      <MonthCard
        v-for="month in timeline.visibleMonths"
        :key="formatYearMonth(month)"
        :month="month"
        :highlight="
          highlight && month.entries.some((e) => e.id === highlight) ? highlight : undefined
        "
      />
      <MonthPaging direction="down" />
    </div>
  </div>
  <Teleport to="body" v-if="desktop">
    <UnscheduledPanel :busy="isScheduling" @schedule="requestAutoSchedule"
      ><InboxPlans :busy="isScheduling" @schedule="requestAutoSchedule"
    /></UnscheduledPanel>
  </Teleport>
  <Modal v-else v-model="inbox" :title="t('unscheduled.title')"
    ><InboxPlans mobile :busy="isScheduling" @schedule="requestAutoSchedule"
  /></Modal>
  <EntryDialog />
  <SearchPanel v-model="search" @select="reveal" />
  <FilterDialog v-model="filter" />
  <AIScheduleConfirmDialog v-model="confirmVisible" :plan="schedulePlan" @confirm="schedule" />
  <AutoSchedulePromptDialog
    v-model="promptVisible"
    :loading="isScheduling"
    @confirm="performAutoSchedule"
  />
</template>
<style scoped>
.brand,
.actions {
  display: flex;
  align-items: center;
}
.brand {
  gap: 8px;
}
.mark {
  width: 25px;
  height: 27px;
}
.brand h1 {
  font-size: 18px;
  font-weight: 700;
}
.actions {
  gap: 4px;
}
.actions .add {
  min-height: 34px;
  padding: 6px 13px;
  margin-left: 6px;
  font-size: 14px;
  border-radius: 9px;
  gap: 5px;
}
.tray {
  position: relative;
}
.tray span {
  position: absolute;
  top: 0;
  right: 0;
  font-size: 10px;
  line-height: 15px;
  border-radius: 10px;
  min-width: 15px;
  padding: 0 3px;
  color: white;
  background: var(--fill);
}
.page {
  padding-top: 6px;
}
@media (max-width: 540px) {
  .brand {
    gap: 5px;
  }
  .brand h1 {
    font-size: 17px;
  }
  .actions {
    gap: 0;
  }
  .actions .add {
    padding: 6px 9px;
    margin-left: 4px;
  }
  .actions .icon-btn,
  .brand :deep(.icon-btn) {
    width: 33px;
  }
}
@media (max-width: 380px) {
  .actions .add span {
    display: none;
  }
}
@media (max-width: 345px) {
  .mark {
    display: none;
  }
}
</style>
