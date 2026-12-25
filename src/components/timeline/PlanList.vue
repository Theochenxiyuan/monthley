<script setup lang="ts">
import Draggable from 'vuedraggable';
import { computed, useTemplateRef } from 'vue';
import type { ComponentPublicInstance } from 'vue';
import type { TimelineMonth, TimelineEntry } from '@/types/models';
import { useSettingsStore } from '@/stores/settings';
import { useFiltersStore } from '@/stores/filters';
import { useTimelineStore } from '@/stores/timeline';
import { beginPlanDrag, endPlanDrag, usePlanListFlip } from '@/composables/usePlanListFlip';
import EntryItem from '../EntryItem.vue';
import { useI18n } from 'vue-i18n';

const props = defineProps<{ month?: TimelineMonth; late?: boolean; highlight?: string }>();
const filters = useFiltersStore();
const timeline = useTimelineStore();
const settings = useSettingsStore();
const isList = computed(() => settings.planLayout === 'list');
// SortableJS 跨列表时用严格不等式判断落点。让两个区域略微重叠，避免正中间无法放下。
const invertedSwapThreshold = 1.01;
const { t } = useI18n();
const entries = computed(() => props.month?.entries ?? timeline.unscheduledEntries);
const draggableRef = useTemplateRef<ComponentPublicInstance>('draggableRef');

function visible(entry: TimelineEntry) {
  const { type, status } = filters.activeFilters;
  return (
    !props.month ||
    entry.id === props.highlight ||
    ((!type.length || type.includes(entry.type)) &&
      (!status.length || status.includes(entry.status)))
  );
}

const layoutSignature = computed(() =>
  [
    isList.value ? 'L' : 'T',
    ...entries.value.map(
      (entry) => `${entry.id}:${visible(entry) ? 1 : 0}:${entry.status}:${entry.type}:${entry.name}`,
    ),
  ].join('|'),
);

usePlanListFlip(() => {
  const el = draggableRef.value?.$el;
  return el instanceof HTMLElement ? el : null;
}, layoutSignature);
const hidden = computed(() => entries.value.filter((e) => !visible(e)).length);
function save() {
  timeline.lastUpdated = new Date();
  timeline.saveLocal();
}
</script>
<template>
  <Draggable
    ref="draggableRef"
    :list="entries"
    item-key="id"
    class="plans"
    :class="{ 'plans--list': isList }"
    group="timeline"
    draggable=".plan"
    :delay="260"
    :delay-on-touch-only="true"
    :animation="240"
    easing="cubic-bezier(0.22, 1, 0.36, 1)"
    :inverted-swap-threshold="invertedSwapThreshold"
    ghost-class="ghost"
    chosen-class="chosen"
    drag-class="dragging-item"
    :empty-insert-threshold="24"
    @start="beginPlanDrag"
    @end="endPlanDrag"
    @change="save"
  >
    <template #item="{ element }">
      <div
        v-show="visible(element)"
        class="plan"
        :class="{ highlight: element.id === highlight }"
        :data-entry="element.id"
      >
        <EntryItem
          :entry="element"
          :list="isList"
          :month="month"
          :warning="late && element.status !== 'completed'"
        />
      </div>
    </template>
    <template #footer>
      <div v-if="!entries.length" class="empty"><slot /></div>
      <slot v-else name="add" :list="isList" />
      <p v-if="hidden" class="muted small hidden-count">
        {{ hidden }} {{ t('monthCard.hiddenEntries') }}
      </p>
    </template>
  </Draggable>
</template>
<style scoped>
.plans {
  container: plans / inline-size;
  min-height: 48px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  align-content: flex-start;
  gap: 8px;
  padding: 4px 0;
}
.plans--list {
  display: block;
  padding-block: 0;
}
.plans--list .plan {
  border-bottom: 1px solid var(--rule);
  border-radius: 0;
}
.plan {
  max-width: 100%;
  min-width: 0;
  display: flex;
  border-radius: 10px;
  transition: box-shadow 220ms var(--ease-out-expo);
}
.highlight {
  box-shadow: 0 0 0 2.5px var(--amber);
  animation: plan-highlight-pulse 1.6s var(--ease-out-expo);
}
.empty,
.hidden-count {
  width: 100%;
}
.inbox-list {
  padding-top: 12px;
}
.ghost {
  opacity: 0.38;
  background: var(--accent-soft);
  border-radius: 10px;
}
.chosen :deep(.entry-item) {
  box-shadow: 0 8px 22px color-mix(in srgb, var(--ink) 14%, transparent);
}
.dragging-item :deep(.entry-item) {
  opacity: 0.96;
  box-shadow: 0 12px 28px color-mix(in srgb, var(--ink) 18%, transparent);
  transform: scale(1.02);
}
.empty {
  height: 100%;
}
.hidden-count {
  padding: 10px;
  text-align: center;
}
</style>
