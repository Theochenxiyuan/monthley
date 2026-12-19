import { ref, computed, watch, type Ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { notify } from '@/components/ui/feedback';
import { useTimelineStore } from '@/stores/timeline';
import { supabase } from '@/lib/supabase';
import type { YearData } from './useYearSummary';
interface AiYearSummary {
  title: string;
  overview: string;
  highlights: string[];
  patterns: string[];
  suggestions: string[];
}

interface CachedAiYearSummary {
  year: number;
  generatedAt: string;
  inputHash: string;
  result: AiYearSummary;
}

interface AiSummaryResponse {
  data: AiYearSummary;
}

export function useReviewLetter(currentYear: Ref<number>, yearData: Ref<YearData | null>) {
  const { t, locale } = useI18n();
  const timelineStore = useTimelineStore();
  const yearMonths = computed(() =>
    timelineStore.allMonths
      .filter((month) => month.year === currentYear.value && month.entries.length > 0)
      .map((month) => ({
        month: month.month,
        entries: month.entries.map((entry) => ({
          title: entry.name,
          type: entry.type,
          status: entry.status,
          notes: entry.notes || undefined,
        })),
      })),
  );

  const aiPayload = computed(() => ({
    year: currentYear.value,
    locale: locale.value === 'zh-CN' ? 'zh-CN' : 'en-US',
    stats: yearData.value
      ? {
          total: yearData.value.total,
          completed: yearData.value.completed,
          inProgress: yearData.value.inProgress,
          notStarted: yearData.value.notStarted,
          completionRate: yearData.value.completionRate,
          activeMonths: yearData.value.activeMonths,
          streakMonths: yearData.value.streakMonths,
          typeBreakdown: yearData.value.typeBreakdown,
          topMonth: yearData.value.topMonth,
        }
      : null,
    months: yearMonths.value,
  }));

  const currentInputHash = computed(() => createSimpleHash(JSON.stringify(aiPayload.value)));
  const cacheKey = computed(() => `aiYearSummary:${locale.value}:${currentYear.value}`);

  const aiSummary = ref<CachedAiYearSummary | null>(null);
  const isGeneratingAi = ref(false);

  watch(cacheKey, loadCachedAiSummary, { immediate: true });

  function createSimpleHash(value: string): string {
    let hash = 0;
    for (let i = 0; i < value.length; i++) {
      hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
    }
    return hash.toString(36);
  }

  function loadCachedAiSummary() {
    const cached = localStorage.getItem(cacheKey.value);
    if (!cached) {
      aiSummary.value = null;
      return;
    }

    try {
      const parsed = JSON.parse(cached) as CachedAiYearSummary;
      aiSummary.value = parsed.year === currentYear.value ? parsed : null;
    } catch {
      aiSummary.value = null;
    }
  }

  async function generateAiSummary() {
    if (!yearData.value || isGeneratingAi.value) return;
    if (!supabase) {
      notify.error(t('sync.errorNotConfigured'));
      return;
    }

    const requestYear = currentYear.value;
    const requestCacheKey = cacheKey.value;
    const requestHash = currentInputHash.value;

    isGeneratingAi.value = true;
    try {
      const { data, error } = await supabase.functions.invoke<AiSummaryResponse>(
        'generate-year-summary',
        {
          body: aiPayload.value,
        },
      );

      if (error) throw error;
      if (!data?.data) throw new Error('AI summary response is empty');

      const saved: CachedAiYearSummary = {
        year: requestYear,
        generatedAt: new Date().toISOString(),
        inputHash: requestHash,
        result: data.data,
      };
      localStorage.setItem(requestCacheKey, JSON.stringify(saved));

      if (cacheKey.value === requestCacheKey) {
        aiSummary.value = saved;
      }

      notify.success(t('yearSummary.aiGenerated'));
    } catch (error) {
      console.error('AI year summary failed:', error);
      notify.error(t('yearSummary.aiFailed'));
    } finally {
      isGeneratingAi.value = false;
    }
  }

  function formatAiGeneratedAt(value: string): string {
    return new Intl.DateTimeFormat(locale.value === 'zh-CN' ? 'zh-CN' : 'en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(value));
  }

  function getAiShareText(): string {
    if (!aiSummary.value) return '';
    const result = aiSummary.value.result;
    const sections = [
      `# ${result.title}`,
      '',
      result.overview,
      '',
      `## ${t('yearSummary.aiHighlights')}`,
      ...result.highlights.map((item) => `- ${item}`),
      '',
      `## ${t('yearSummary.aiPatterns')}`,
      ...result.patterns.map((item) => `- ${item}`),
      '',
      `## ${t('yearSummary.aiSuggestions')}`,
      ...result.suggestions.map((item) => `- ${item}`),
    ];
    return sections.join('\n');
  }

  async function copyAiSummary() {
    const text = getAiShareText();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      notify.success(t('yearSummary.copySuccess'));
    } catch {
      notify.error(t('yearSummary.copyFailed'));
    }
  }

  return {
    aiSummary,
    isGeneratingAi,
    currentInputHash,
    generateAiSummary,
    copyAiSummary,
    formatAiGeneratedAt,
  };
}
