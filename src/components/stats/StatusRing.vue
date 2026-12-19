<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { StatusStat } from '@/composables/useStats';
const props = defineProps<{ statusStats: StatusStat[]; totalCount: number }>();
const { t } = useI18n();
const colors = { not_started: 'var(--line)', in_progress: 'var(--accent)', completed: 'var(--success)' };
const ring = computed(() => {
  let start = 0;
  const stops = props.statusStats.map((item) => {
    const from = start;
    start += (item.count / props.totalCount) * 100;
    return colors[item.status] + ' ' + from + '% ' + start + '%';
  });
  return 'conic-gradient(' + stops.join(',') + ')';
});
</script>
<template>
  <section class="panel stack">
    <h3>{{ t('stats.statusDistribution') }}</h3>
    <div class="chart">
      <div class="ring" :style="{ background: ring }">
        <strong>{{ totalCount }}</strong>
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
  padding: 12px;
  border-radius: 50%;
}
.ring strong {
  display: grid;
  place-items: center;
  width: 78px;
  height: 78px;
  background: var(--surface);
  border-radius: 50%;
  font-size: 28px;
  font-weight: 600;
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
