<script setup lang="ts">
import Button from '@/volt/Button.vue';
import SecondaryButton from '@/volt/SecondaryButton.vue';
import { computed, shallowRef, useTemplateRef } from 'vue';
import { useI18n } from 'vue-i18n';
import Tabs from '@/volt/Tabs.vue';
import TabList from '@/volt/TabList.vue';
import Tab from '@/volt/Tab.vue';
import TabPanels from '@/volt/TabPanels.vue';
import TabPanel from '@/volt/TabPanel.vue';
import Select from '@/volt/Select.vue';
import { Sparkles, Copy, Share2, RefreshCw, Trophy, BookMarked } from '@lucide/vue';
import { useStatsStore } from '@/stores/stats';

import { useYearSummary } from '@/composables/useYearSummary';
import { useReviewLetter } from '@/composables/useReviewLetter';
import { shareReview } from '@/utils/shareReview';
import { entryTypes } from '@/types/models';
import { entryIcons } from '../ui/entryIcons';
import { notify } from '../ui/feedback';

const props = defineProps<{ initialYear: number; embedded?: boolean }>();
const { t, locale } = useI18n();
const statsStore = useStatsStore();

statsStore.init(props.initialYear);
const currentYear = computed({
  get: () => statsStore.selectedYear ?? props.initialYear,
  set: (val) => {
    statsStore.selectedYear = val;
  },
});
const { yearData, availableYears } = useYearSummary(currentYear);

const activeTab = shallowRef('ai');
const {
  aiSummary,
  isGeneratingAi,
  currentInputHash,
  generateAiSummary,
  copyAiSummary,
  formatAiGeneratedAt,
} = useReviewLetter(currentYear, yearData);
const sharing = shallowRef(false);
const aiCard = useTemplateRef('aiCard');
const summaryCard = useTemplateRef('summaryCard');
const letterBlocks = {
  highlights: 'aiHighlights',
  patterns: 'aiPatterns',
  suggestions: 'aiSuggestions',
} as const;
const cardStats = computed(() => ({
  totalPlans: yearData.value?.total,
  completionRate: yearData.value?.completionRate + '%',
  activeMonths: yearData.value?.activeMonths,
  streakMonths: yearData.value?.streakMonths,
}));
const topMonthLabel = computed(() => {
  if (!yearData.value?.topMonth) return '';
  return new Intl.DateTimeFormat(locale.value === 'zh-CN' ? 'zh-CN' : 'en-US', {
    month: 'long',
  }).format(new Date(yearData.value.year, yearData.value.topMonth.month - 1, 1));
});

async function share() {
  const letter = activeTab.value === 'ai';
  const card = letter ? aiCard.value : summaryCard.value;
  if (!card || sharing.value) return;
  sharing.value = true;
  try {
    await shareReview(card, currentYear.value, letter);
  } catch {
    notify.error(t('journal.shareError'));
  } finally {
    sharing.value = false;
  }
}
</script>
<template>
  <div class="stack">
    <div class="between">
      <h3 class="row"><BookMarked />{{ t(embedded ? 'journal.year' : 'yearSummary.title') }}</h3>
      <Select
        v-model="currentYear"
        :aria-label="t('journal.year')"
        :options="availableYears"
        :disabled="sharing"
        size="small"
      />
    </div>
    <p v-if="!yearData" class="muted">{{ t('yearSummary.noData') }}</p>
    <Tabs v-else v-model:value="activeTab" lazy class="stack">
      <TabList class="review-tabs" :aria-label="t('yearSummary.title')">
        <Tab value="ai">{{ t('yearSummary.aiTab') }}</Tab>
        <Tab value="stats">{{ t('yearSummary.statsTab') }}</Tab> </TabList
      ><TabPanels style="padding: 0">
        <TabPanel value="ai" class="stack">
          <template v-if="!aiSummary">
            <div class="intro stack">
              <Sparkles />
              <h3>{{ t('yearSummary.aiEmptyTitle') }}</h3>
              <p>{{ t('yearSummary.aiEmptyDescription') }}</p>
            </div>
            <p class="small muted">{{ t('yearSummary.aiPrivacyNote') }}</p>
            <Button :loading="isGeneratingAi" :disabled="isGeneratingAi" @click="generateAiSummary">
              <Sparkles />{{ t('yearSummary.generateAi') }}
            </Button>
          </template>
          <template v-else>
            <article ref="aiCard" class="letter stack">
              <div class="kicker">Monthley · {{ currentYear }}</div>
              <h2>{{ aiSummary.result.title }}</h2>
              <p class="muted small">
                {{
                  t('yearSummary.generatedAt', { time: formatAiGeneratedAt(aiSummary.generatedAt) })
                }}
              </p>
              <p>{{ aiSummary.result.overview }}</p>
              <section v-for="(label, key) in letterBlocks" :key="key">
                <h4>{{ t('yearSummary.' + label) }}</h4>
                <ul>
                  <li v-for="(line, i) in aiSummary.result[key]" :key="i">{{ line }}</li>
                </ul>
              </section>
            </article>
            <p v-if="aiSummary.inputHash !== currentInputHash" class="hint">
              {{ t('yearSummary.aiStaleNote') }}
            </p>
            <div class="row">
              <SecondaryButton
                class="btn small"
                :loading="isGeneratingAi"
                :disabled="isGeneratingAi"
                @click="generateAiSummary"
              >
                <RefreshCw />{{ t('yearSummary.regenerateAi') }}
              </SecondaryButton>
              <SecondaryButton class="btn small" @click="copyAiSummary">
                <Copy />{{ t('yearSummary.copyAi') }}
              </SecondaryButton>
            </div>
            <Button :disabled="sharing" :loading="sharing" @click="share">
              <Share2 />{{ t('yearSummary.shareAiImage') }}
            </Button>
          </template>
        </TabPanel>
        <TabPanel value="stats" class="stack">
          <article ref="summaryCard" class="letter stack">
            <h3>{{ t('yearSummary.heading', { year: currentYear }) }}</h3>
            <div class="totals">
              <div v-for="(value, label) in cardStats" :key="label">
                <strong>{{ value }}</strong>{{ t('yearSummary.' + label) }}
              </div>
            </div>
            <div v-for="type in entryTypes" :key="type" class="type row" :data-kind="type">
              <component :is="entryIcons[type]" />{{ t('entry.types.' + type) }}
              <span
                ><i :style="{ width: (yearData.typeBreakdown[type] / yearData.total) * 100 + '%' }"
              /></span>
              {{ yearData.typeBreakdown[type] }}
            </div>
            <p v-if="yearData.topMonth" class="top">
              <Trophy />{{
                t('yearSummary.topMonth', { month: topMonthLabel, count: yearData.topMonth.count })
              }}
            </p>
            <div class="kicker">Monthley</div>
          </article>
          <Button :disabled="sharing" :loading="sharing" @click="share">
            <Share2 />{{ t('yearSummary.share') }}
          </Button>
        </TabPanel>
      </TabPanels></Tabs
    >
  </div>
</template>
<style scoped>
.review-tabs :deep([role='tab']) {
  flex: 1;
  padding: 12px 4px;
  font-size: 14px;
}
.intro,
.letter {
  padding: 20px 16px;
  color: var(--text);
  font-size: 14px;
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: 13px;
  overflow-wrap: anywhere;
}
.intro {
  align-items: center;
  text-align: center;
  background: var(--accent-soft);
  border: none;
  padding: 28px 16px;
}
.intro svg {
  color: var(--accent);
  width: 32px;
  height: 32px;
}
.letter h2,
.letter h3,
.intro h3 {
  color: var(--accent-strong);
  font-size: 20px;
}
.letter h4 {
  color: var(--accent);
}
.letter ul {
  padding-left: 18px;
  margin-top: 6px;
}
.letter li + li {
  margin-top: 6px;
}
.kicker {
  font:
    italic 16px Georgia,
    serif;
  color: var(--accent);
}
.totals {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
  font-size: 12px;
  text-align: center;
}
.totals div {
  padding: 8px;
  background: var(--accent-soft);
  border-radius: 9px;
}
.totals strong {
  display: block;
  color: var(--accent-strong);
  font-size: 25px;
  font-weight: 600;
}
.type {
  font-size: 13px;
  color: var(--tone);
}
.type span {
  flex: 1;
  background: var(--wash);
  border-radius: 5px;
  overflow: hidden;
}
.type i {
  display: block;
  height: 6px;
  background: var(--tone);
}
.top {
  color: var(--amber);
  display: flex;
  gap: 8px;
  font-size: 13px;
}
</style>
