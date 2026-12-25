<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { motion } from 'motion-v';
import type { StatusStat } from '@/composables/useStats';
import { useAnimatedNumber } from '@/composables/useAnimatedNumber';
import { crispEase } from '@/utils/motion';

const props = defineProps<{ statusStats: StatusStat[]; totalCount: number }>();
const { t } = useI18n();
const animatedTotal = useAnimatedNumber(() => props.totalCount);
const colors = {
  not_started: 'var(--line)',
  in_progress: 'var(--accent)',
  completed: 'var(--success)',
};

const RADIUS = 45;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const segments = computed(() => {
  const total = props.totalCount || 1;
  let accumulated = 0;
  return props.statusStats
    .filter((item) => item.count > 0)
    .map((item) => {
      const ratio = item.count / total;
      const length = ratio * CIRCUMFERENCE;
      const rotation = -90 + accumulated * 360;
      const delay = accumulated * 0.25;
      accumulated += ratio;
      return {
        status: item.status,
        color: colors[item.status],
        length,
        rotation,
        delay,
      };
    });
});
</script>
<template>
  <section class="panel stack">
    <h3>{{ t('stats.statusDistribution') }}</h3>
    <div class="chart">
      <div class="ring">
        <svg viewBox="0 0 102 102" class="ring-svg" aria-hidden="true">
          <circle cx="51" cy="51" :r="RADIUS" class="ring-track" />
          <g
            v-for="seg in segments"
            :key="seg.status"
            :transform="`rotate(${seg.rotation} 51 51)`"
          >
            <motion.circle
              cx="51"
              cy="51"
              :r="RADIUS"
              fill="none"
              :stroke="seg.color"
              stroke-width="12"
              :stroke-dasharray="`${seg.length} ${CIRCUMFERENCE}`"
              :initial="{ strokeDashoffset: seg.length }"
              :animate="{ strokeDashoffset: 0 }"
              :transition="{ duration: 0.42, delay: seg.delay, ease: crispEase }"
            />
          </g>
        </svg>
        <strong>{{ animatedTotal }}</strong>
      </div>
      <div class="legend">
        <div v-for="item in statusStats" :key="item.status" class="stat">
          <i :style="{ background: colors[item.status] }" />{{ t('entry.statuses.' + item.status)
          }}<b>{{ item.count }}</b
          ><span class="muted">{{ item.percentage }}%</span>
        </div>
      </div>
    </div>
  </section>
</template>
<style scoped>
.chart {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 14px;
  flex: 1;
}
.ring {
  position: relative;
  width: 102px;
  height: 102px;
  display: grid;
  place-items: center;
}
.ring-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.ring-track {
  fill: none;
  stroke: var(--wash);
  stroke-width: 12;
}
.ring strong {
  position: relative;
  display: grid;
  place-items: center;
  width: 78px;
  height: 78px;
  border-radius: 50%;
  font-size: 28px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.legend {
  display: grid;
  gap: 12px;
  flex: 1;
  min-width: 126px;
  font-variant-numeric: tabular-nums;
}
.stat {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
}
.stat i {
  width: 9px;
  height: 9px;
  border-radius: 50%;
}
.stat b {
  margin-left: auto;
}
.stat span {
  font-size: 12px;
  width: 32px;
  text-align: right;
}
</style>
