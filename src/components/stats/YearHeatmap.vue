<script setup lang="ts">
import { computed, nextTick, shallowRef, useTemplateRef, watch } from 'vue';
import { onClickOutside, onKeyStroke, useResizeObserver } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { AnimatePresence, motion } from 'motion-v';
import type { YearHeatmapCell } from '@/composables/useStats';
import { formatMonth } from '@/utils/dateFormatter';
import { crispSpring } from '@/utils/motion';

const props = defineProps<{ heatmapData: YearHeatmapCell[]; years: number[] }>();
const { t, locale } = useI18n();
const monthSuffix = computed(() => (locale.value === 'zh-CN' ? t('timeline.month') : ''));
const cells = computed(() => {
  const max = Math.max(1, ...props.heatmapData.map((cell) => cell.count));
  return props.heatmapData.map((cell, index) => ({
    index,
    key: cell.label,
    level: Math.ceil((cell.count / max) * 4),
    detail: t('stats.heatmapDetail', { month: formatMonth(cell), count: cell.count }, cell.count),
  }));
});
const rows = computed(() =>
  props.years.map((year, i) => ({ year, cells: cells.value.slice(i * 12, i * 12 + 12) })),
);

const grid = useTemplateRef('grid');
const tooltip = useTemplateRef('tooltip');
const active = shallowRef<number>();
const tabStop = shallowRef(0);
const tipPos = shallowRef({ left: 0, top: 0 });
const tipSliding = shallowRef(false);

async function show(event: Event, index: number) {
  const target = event.currentTarget as HTMLButtonElement;
  if (event.type === 'focus') tabStop.value = index;
  tipSliding.value = active.value !== undefined && active.value !== index;
  active.value = index;
  await nextTick();
  if (!tooltip.value || !grid.value || active.value !== index) return;
  const center = target.offsetLeft + target.offsetWidth / 2;
  const width = tooltip.value.offsetWidth;
  const left = Math.max(0, Math.min(center - width / 2, grid.value.clientWidth - width));
  tipPos.value = { left, top: target.offsetTop };
}
function hide() {
  active.value = undefined;
  tipSliding.value = false;
}
watch(cells, () => {
  hide();
  if (tabStop.value >= cells.value.length) tabStop.value = 0;
});
onClickOutside(grid, hide);
onKeyStroke('Escape', hide);
useResizeObserver(grid, hide);

function navigate(event: KeyboardEvent) {
  const steps: Record<string, number> = {
    ArrowLeft: -1,
    ArrowRight: 1,
    ArrowUp: -12,
    ArrowDown: 12,
  };
  const step = steps[event.key];
  if (!step) return;
  event.preventDefault();
  grid.value?.querySelectorAll('button')[tabStop.value + step]?.focus();
}
</script>
<template>
  <section class="panel stack">
    <div class="between">
      <h3>{{ t('stats.yearHeatmap') }}</h3>
      <div class="legend">
        {{ t('stats.less') }}<i v-for="n in 5" :key="n" :class="'level-' + (n - 1)" />{{
          t('stats.more')
        }}
      </div>
    </div>
    <div
      ref="grid"
      class="grid"
      role="group"
      :aria-label="t('stats.yearHeatmap')"
      @keydown="navigate"
    >
      <div class="months">
        <span /><span v-for="n in 12" :key="n">{{ n }}{{ monthSuffix }}</span>
      </div>
      <div v-for="row in rows" :key="row.year" class="months">
        <span>{{ row.year }}</span>
        <button
          v-for="cell in row.cells"
          :key="cell.key"
          type="button"
          class="cell"
          :class="['level-' + cell.level, { active: active === cell.index }]"
          :aria-label="cell.detail"
          :tabindex="tabStop === cell.index ? 0 : -1"
          @pointerenter="$event.pointerType === 'mouse' && show($event, cell.index)"
          @pointerleave="$event.pointerType === 'mouse' && hide()"
          @click="show($event, cell.index)"
          @focus="show($event, cell.index)"
          @blur="active === cell.index && hide()"
        />
      </div>
      <AnimatePresence>
        <div
          v-if="active !== undefined"
          ref="tooltip"
          class="heatmap-tip-anchor"
          :class="{ sliding: tipSliding }"
          :style="{ left: tipPos.left + 'px', top: tipPos.top + 'px' }"
        >
          <motion.span
            role="tooltip"
            class="heatmap-tip"
            :initial="{ opacity: 0, y: 4, scale: 0.94 }"
            :animate="{ opacity: 1, y: 0, scale: 1 }"
            :exit="{ opacity: 0, y: 3, scale: 0.95 }"
            :transition="crispSpring"
          >
            {{ cells[active]?.detail }}
          </motion.span>
        </div>
      </AnimatePresence>
    </div>
  </section>
</template>
<style scoped>
.legend,
.grid {
  display: grid;
  gap: 5px;
  color: var(--muted);
  font-size: 12px;
  text-align: center;
  font-variant-numeric: tabular-nums;
}
.legend {
  display: flex;
  align-items: center;
  gap: 4px;
}
.grid {
  position: relative;
}
.legend i {
  width: 12px;
  height: 12px;
  border-radius: 3px;
}
.months {
  display: grid;
  grid-template-columns: 36px repeat(12, minmax(0, 1fr));
  white-space: nowrap;
  align-items: center;
  gap: 4px;
}
.cell {
  height: 30px;
  border-radius: 5px;
  transition:
    transform 140ms var(--ease-out-expo),
    background-color 180ms var(--ease-out-expo);
}
@media (hover: hover) {
  .cell:hover {
    transform: scale(1.08);
  }
}
.cell:active {
  transform: scale(0.92);
}
.cell.active,
.cell:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}
.heatmap-tip-anchor {
  position: absolute;
  z-index: 2;
  transform: translateY(calc(-100% - 8px));
  pointer-events: none;
}
.heatmap-tip-anchor.sliding {
  transition:
    left 140ms var(--ease-out-expo),
    top 140ms var(--ease-out-expo);
}
.heatmap-tip {
  display: inline-block;
  white-space: nowrap;
  padding: 6px 10px;
  border-radius: 8px;
  color: var(--paper);
  background: var(--ink);
  box-shadow: var(--shadow);
  font-size: 13px;
}
.level-0 {
  background: var(--wash);
}
.level-1 {
  background: color-mix(in srgb, var(--accent-strong) 25%, var(--wash));
}
.level-2 {
  background: color-mix(in srgb, var(--accent-strong) 50%, var(--wash));
}
.level-3 {
  background: color-mix(in srgb, var(--accent-strong) 75%, var(--wash));
}
.level-4 {
  background: var(--accent-strong);
}
@media (max-width: 480px) {
  .months {
    gap: 2px;
    grid-template-columns: 30px repeat(12, minmax(0, 1fr));
    font-size: 10px;
  }
  .cell {
    height: 22px;
    border-radius: 4px;
  }
}
@media (max-width: 390px) {
  .months:lang(zh) {
    grid-template-columns: 28px repeat(9, minmax(0, 1fr)) repeat(3, minmax(2.2em, 1fr));
    gap: 1px;
  }
}
</style>
