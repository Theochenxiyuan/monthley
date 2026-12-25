<script setup lang="ts">
import { computed, defineAsyncComponent, shallowRef } from 'vue';
import { useI18n } from 'vue-i18n';
import { useMediaQuery } from '@vueuse/core';
import { BookMarked, ChartNoAxesColumn, ArrowUpRight } from '@lucide/vue';
import { motion } from 'motion-v';
import { useStats } from '@/composables/useStats';
import { useDesktopAppOffset } from '@/composables/useDesktopAppOffset';
import { useAnimatedNumber } from '@/composables/useAnimatedNumber';
import { crispEase } from '@/utils/motion';
import StatCard from '@/components/stats/StatCard.vue';
import StatusRing from '@/components/stats/StatusRing.vue';
import TypeDistribution from '@/components/stats/TypeDistribution.vue';
import YearHeatmap from '@/components/stats/YearHeatmap.vue';
import Modal from '@/components/ui/Modal.vue';
const YearSummaryPanel = defineAsyncComponent(
  () => import('@/components/stats/YearSummaryPanel.vue'),
);
const { t } = useI18n();
const {
  totalCount,
  completedCount,
  inProgressCount,
  completionRate,
  totalMonthsWithEntries,
  typeStats,
  statusStats,
  yearHeatmapData,
  years,
} = useStats();
const animatedRate = useAnimatedNumber(completionRate);
const desktop = useMediaQuery('(min-width: 1032px)');
const open = shallowRef(false);
const { offsetX, isResettingOffset } = useDesktopAppOffset();
const year = new Date().getFullYear();
const sideStyle = computed(() => ({ '--edge': 'calc(50vw + ' + (offsetX.value + 372) + 'px)' }));
</script>
<template>
  <header class="action-bar">
    <h1>{{ t('stats.title') }}</h1>
    <button v-if="!desktop && totalCount" class="btn soft" @click="open = true">
      <BookMarked />{{ t('yearSummary.title') }}
    </button>
  </header>
  <div class="page stack">
    <div v-if="!totalCount" class="panel stack blank">
      <ChartNoAxesColumn />
      <h3>{{ t('stats.noData') }}</h3>
      <RouterLink class="btn primary" to="/timeline"
        >{{ t('timeline.title') }}<ArrowUpRight
      /></RouterLink>
    </div>
    <template v-else>
      <motion.section
        class="overview"
        :initial="{ opacity: 0, y: 8 }"
        :animate="{ opacity: 1, y: 0 }"
        :transition="{ duration: 0.24, ease: crispEase }"
      >
        <div class="rate">
          <p>{{ t('stats.completionRate') }}</p>
          <strong>{{ animatedRate }}<small>%</small></strong>
        </div>
        <div class="metrics">
          <StatCard :label="t('stats.totalEntries')" :value="totalCount" />
          <StatCard :label="t('stats.completed')" :value="completedCount" />
          <StatCard :label="t('stats.inProgress')" :value="inProgressCount" />
          <StatCard :label="t('stats.totalMonths')" :value="totalMonthsWithEntries" />
        </div>
      </motion.section>
      <motion.div
        class="charts"
        :initial="{ opacity: 0, y: 8 }"
        :animate="{ opacity: 1, y: 0 }"
        :transition="{ duration: 0.24, delay: 0.045, ease: crispEase }"
      >
        <TypeDistribution :type-stats="typeStats" />
        <StatusRing :status-stats="statusStats" :total-count="totalCount" />
      </motion.div>
      <motion.div
        :initial="{ opacity: 0, y: 8 }"
        :animate="{ opacity: 1, y: 0 }"
        :transition="{ duration: 0.24, delay: 0.09, ease: crispEase }"
      >
        <YearHeatmap :heatmap-data="yearHeatmapData" :years="years" />
      </motion.div>
      <Teleport v-if="desktop" to="body">
        <aside
          class="floating review"
          :class="{ resetting: isResettingOffset }"
          :style="sideStyle"
        >
          <YearSummaryPanel :initial-year="year" />
        </aside>
      </Teleport>
      <Modal v-else v-model="open" :title="t('yearSummary.title')">
        <YearSummaryPanel :initial-year="year" embedded />
      </Modal>
    </template>
  </div>
</template>
<style scoped>
.blank {
  padding: 60px 20px;
  text-align: center;
  align-items: center;
}
.blank > svg {
  width: 50px;
  height: 50px;
  color: var(--accent);
}
.overview {
  border: 1px solid var(--line);
  border-radius: 14px;
  overflow: hidden;
}
.rate {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 22px;
  color: var(--accent-strong);
  background: var(--accent-soft);
  font-size: 14px;
}
.rate strong {
  font-size: 32px;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}
.rate small {
  font-size: 18px;
}
.metrics {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  padding: 18px 4px;
}
.charts {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}
.review {
  position: fixed;
  z-index: 40;
  top: 90px;
  width: clamp(294px, calc(100vw - var(--edge) - 12px), 372px);
  left: min(var(--edge), calc(100vw - 306px));
  max-height: calc(100dvh - 110px);
  overflow: auto;
  padding: 16px;
  animation: panel-fade-in 180ms var(--ease-out-expo) both;
}
.review.resetting {
  transition: left 280ms var(--ease-sheet);
}
@media (max-width: 670px) {
  .charts {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 374px) {
  .metrics {
    grid-template-columns: 1fr 1fr;
    row-gap: 14px;
  }
}
</style>
