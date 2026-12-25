<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import Menu from '@/volt/Menu.vue';
import { computed, onUnmounted, shallowRef, useId, useTemplateRef, watch } from 'vue';
import type { MenuItem } from 'primevue/menuitem';
import {
  Check,
  Circle,
  CircleCheck,
  CircleDot,
  CirclePlay,
  Pencil,
  CalendarArrowUp,
  Trash2,
  Clock3,
} from '@lucide/vue';
import type { TimelineEntry, TimelineMonth } from '@/types/models';
import { useTimelineStore } from '@/stores/timeline';
import { useDialogStore } from '@/stores/dialog';
import { askConfirmation, notify } from './ui/feedback';
import { entryIcons } from './ui/entryIcons';

const { t } = useI18n();
const props = defineProps<{
  entry: TimelineEntry;
  month?: TimelineMonth;
  warning?: boolean;
  list: boolean;
}>();
const timeline = useTimelineStore();
const dialog = useDialogStore();
const statusIcons = { not_started: Circle, in_progress: CircleDot, completed: CircleCheck };
const statusChanged = shallowRef(false);
let statusTimer: number | undefined;

watch(
  () => props.entry.status,
  (next, prev) => {
    if (!prev || next === prev) return;
    statusChanged.value = true;
    window.clearTimeout(statusTimer);
    statusTimer = window.setTimeout(() => {
      statusChanged.value = false;
    }, 320);
  },
);

onUnmounted(() => window.clearTimeout(statusTimer));

function advance() {
  if (props.month) timeline.toNextStatus(props.month, props.entry.id);
}
function edit() {
  const { entry, month } = props;
  dialog.open(
    {
      ...entry,
      isUnscheduled: !month,
      month: month ? new Date(month.year, month.month - 1, 1) : null,
    },
    entry.id,
  );
}
async function remove() {
  const { entry, month } = props;
  if (
    !(await askConfirmation(
      t('monthCard.deleteEntry'),
      entry.name + ' · ' + t('monthCard.confirmDelete'),
      true,
    ))
  )
    return;
  if (month) timeline.deleteEntry(month, entry.id);
  else timeline.deleteUnscheduledEntry(entry.id);
  notify.success(t('monthCard.deleteSuccess'));
}

const menu = useTemplateRef('menu');
const menuId = useId();
const actions = computed<MenuItem[]>(() => {
  const { entry, month } = props;
  const items: MenuItem[] = [];
  if (!month)
    items.push({
      label: t('monthCard.moveToCurrentMonth'),
      symbol: CalendarArrowUp,
      command: () => timeline.moveUnscheduledToCurrentMonth(entry.id),
    });
  else if (entry.status !== 'completed') {
    const started = entry.status === 'in_progress';
    items.push({
      label: t(started ? 'monthCard.complete' : 'monthCard.start'),
      symbol: started ? Check : CirclePlay,
      command: advance,
    });
  }
  items.push(
    { label: t('monthCard.edit'), symbol: Pencil, command: edit },
    { label: t('monthCard.delete'), symbol: Trash2, command: remove, danger: true },
  );
  return items;
});
</script>
<template>
  <button
    class="entry-item"
    :class="[entry.status, { 'entry-item--list': list, 'status-pop': statusChanged }]"
    :data-kind="entry.type"
    :title="entry.name"
    aria-haspopup="menu"
    :aria-controls="menuId"
    @click="menu?.toggle($event)"
    @keydown.down.prevent="menu?.toggle($event)"
  >
    <component :is="entryIcons[entry.type]" class="type-icon" />
    <span class="entry-name">{{ entry.name }}</span>
    <span class="status">
      <component v-if="list" :is="statusIcons[entry.status]" class="status-icon" />
      {{ t('entryItem.statusType.' + entry.status + '.' + entry.type) }}
    </span>
    <Clock3 v-if="warning" class="late" :aria-label="t('monthCard.incompletePlans')" />
  </button>
  <Menu ref="menu" :id="menuId" :model="actions" popup class="plan-menu">
    <template #item="{ item, props: bindings }">
      <a v-bind="bindings.action" :class="{ error: item.danger }"
        ><component :is="item.symbol" />{{ item.label }}</a
      >
    </template>
  </Menu>
</template>
<style scoped>
.entry-item {
  --status-color: var(--tag-label);
  --status-bg: var(--tag);
  --divider: color-mix(in srgb, var(--status-color) 25%, transparent);
  display: flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  min-height: 37px;
  padding: 7px 10px;
  border: 1px solid color-mix(in srgb, var(--status-color) 18%, var(--status-bg));
  border-radius: 9px;
  color: var(--ink);
  background: var(--status-bg);
  font-size: 13px;
  font-weight: 500;
  line-height: 1.45;
  text-align: left;
  user-select: none;
  -webkit-user-select: none;
  touch-action: pan-y;
  transition:
    background-color 200ms var(--ease-out-expo),
    border-color 180ms var(--ease-out-expo),
    color 180ms var(--ease-out-expo),
    transform 140ms var(--ease-out-expo),
    box-shadow 180ms var(--ease-out-expo);
}
.entry-item:active {
  transform: scale(0.972);
}
.in_progress {
  --status-color: var(--accent-strong);
  --status-bg: var(--progress-tag);
}
.completed {
  --status-color: var(--completed-label);
  --status-bg: var(--completed-tag);
}
.entry-item:hover,
.entry-item:focus-visible {
  border-color: var(--accent);
}
@media (hover: hover) {
  .entry-item:not(.entry-item--list):hover {
    box-shadow: 0 2px 8px color-mix(in srgb, var(--ink) 7%, transparent);
  }
}
.type-icon {
  width: 17px;
  height: 17px;
  color: var(--tone);
  transition: transform 180ms var(--ease-out-expo);
}
.status {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: var(--status-color);
  font-weight: 600;
  white-space: nowrap;
  flex: none;
  transition: color 200ms var(--ease-out-expo);
}
.status-pop .status {
  animation: status-pop 280ms var(--ease-spring-soft);
}
.entry-name {
  min-width: 0;
  transition: color 200ms var(--ease-out-expo);
}
.entry-item:not(.entry-item--list) .entry-name {
  order: 1;
  padding-left: 7px;
  border-left: 1px solid var(--divider);
  max-width: 208px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.completed .entry-name {
  color: var(--status-color);
  text-decoration: line-through;
}
.late {
  order: 2;
  color: var(--amber);
}
.entry-item--list {
  position: relative;
  width: 100%;
  background: transparent;
  border: 0;
  border-radius: 10px;
  font-size: 15px;
  min-height: 49px;
  margin-block: 2px;
  padding: 10px 10px 10px 12px;
  gap: 11px;
}
.entry-item--list:active {
  transform: scale(0.988);
  background: var(--wash);
}
.entry-item--list:hover {
  background: var(--wash);
}
.entry-item--list.not_started .entry-name {
  color: var(--text);
}
.entry-item--list.not_started .status {
  color: var(--muted);
  font-weight: 500;
}
.entry-item--list.not_started .status-icon {
  opacity: 0.7;
}
.entry-item--list.in_progress {
  background: color-mix(in srgb, var(--accent) 8%, transparent);
}
.entry-item--list.in_progress::before {
  content: '';
  position: absolute;
  left: 0;
  top: 10px;
  bottom: 10px;
  width: 3px;
  border-radius: 999px;
  background: var(--accent);
}
.entry-item--list.in_progress:hover,
.entry-item--list.in_progress:active {
  background: color-mix(in srgb, var(--accent) 13%, transparent);
}
.entry-item--list.in_progress .entry-name {
  font-weight: 600;
}
.entry-item--list.in_progress .status {
  padding: 3px 9px 3px 7px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--accent) 14%, var(--progress-tag));
  border: 1px solid color-mix(in srgb, var(--accent) 26%, transparent);
}
.entry-item--list .type-icon {
  width: 20px;
  height: 20px;
}
.entry-item--list .entry-name {
  flex: 1;
  overflow-wrap: anywhere;
}
.status svg,
.late {
  width: 15px;
  height: 15px;
}
:global(.plan-menu) {
  min-width: 160px;
  border-radius: 12px;
}
@container plans (max-width: 440px) {
  .entry-item--list {
    font-size: 14px;
    gap: 8px;
  }
}
@container plans (max-width: 265px) {
  .entry-item {
    padding-inline: 5px;
    gap: 4px;
  }
  .entry-item--list {
    display: grid;
    grid-template-columns: auto 1fr;
    column-gap: 8px;
    row-gap: 3px;
    padding-left: 10px;
  }
  .entry-item--list .type-icon {
    grid-row: span 2;
  }
  .entry-item--list .status {
    justify-self: start;
  }
}
</style>
