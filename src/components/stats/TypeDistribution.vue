<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { TypeStat } from '@/composables/useStats';
import { entryIcons } from '../ui/entryIcons';
const props = defineProps<{ typeStats: TypeStat[] }>();
const { t } = useI18n();
const total = computed(() => props.typeStats.reduce((sum, item) => sum + item.count, 0) || 1);
</script>
<template>
  <section class="panel stack">
    <h3>{{ t('stats.typeDistribution') }}</h3>
    <div v-for="item in typeStats" :key="item.type" class="type" :data-kind="item.type">
      <component :is="entryIcons[item.type]" />{{ t('entry.types.' + item.type) }}
      <div class="bar"><i :style="{ width: (item.count / total) * 100 + '%' }" /></div>
      <b>{{ item.count }}</b><span class="muted"
        >{{ Math.round((item.count / total) * 100) }}%</span
      >
    </div>
  </section>
</template>
<style scoped>
.type {
  display: flex;
  gap: 9px;
  align-items: center;
  font-size: 14px;
  font-variant-numeric: tabular-nums;
}
.type svg {
  color: var(--tone);
}
.type span {
  font-size: 12px;
  width: 34px;
  text-align: right;
}
.bar {
  flex: 1;
  height: 7px;
  background: var(--wash);
  border-radius: 8px;
  overflow: hidden;
}
.bar i {
  height: 100%;
  display: block;
  background: var(--tone);
  border-radius: 8px;
}
</style>
