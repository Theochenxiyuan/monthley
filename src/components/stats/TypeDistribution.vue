<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { motion } from 'motion-v';
import type { TypeStat } from '@/composables/useStats';
import { crispEase } from '@/utils/motion';
import { entryIcons } from '../ui/entryIcons';

const props = defineProps<{ typeStats: TypeStat[] }>();
const { t } = useI18n();
const total = computed(() => props.typeStats.reduce((sum, item) => sum + item.count, 0) || 1);
</script>
<template>
  <section class="panel stack">
    <h3>{{ t('stats.typeDistribution') }}</h3>
    <div v-for="(item, index) in typeStats" :key="item.type" class="type" :data-kind="item.type">
      <component :is="entryIcons[item.type]" />{{ t('entry.types.' + item.type) }}
      <div class="bar">
        <motion.i
          :initial="{ scaleX: 0 }"
          :animate="{ scaleX: item.count / total }"
          :transition="{ duration: 0.42, delay: index * 0.04, ease: crispEase }"
        />
      </div>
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
  width: 100%;
  height: 100%;
  display: block;
  background: var(--tone);
  border-radius: 8px;
  transform-origin: left center;
}
</style>
