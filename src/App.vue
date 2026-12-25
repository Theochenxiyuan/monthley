<script setup lang="ts">
import { computed, onMounted, onUnmounted, shallowRef, useTemplateRef, watch, watchEffect } from 'vue';
import { usePrimeVue } from 'primevue/config';
import { zh_CN } from 'primelocale/js/zh_CN.js';
import { en } from 'primelocale/js/en.js';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useMediaQuery } from '@vueuse/core';
import { ArrowDown, LoaderCircle, RefreshCw } from '@lucide/vue';
import { MotionConfig, motion } from 'motion-v';
import { useTimelineStore } from '@/stores/timeline';
import { useSettingsStore } from '@/stores/settings';
import { useSync } from '@/composables/useSync';
import { useDesktopAppOffset } from '@/composables/useDesktopAppOffset';
import { usePullToRefresh } from '@/composables/usePullToRefresh';
import { crispSpring } from '@/utils/motion';
import SyncOnboardingDialog from '@/components/SyncOnboardingDialog.vue';
import DesktopTools from '@/components/layout/DesktopTools.vue';
import BottomNav from '@/components/layout/BottomNav.vue';
import FeedbackHost from '@/components/ui/FeedbackHost.vue';

const TAB_ORDER: Record<string, number> = {
  '/timeline': 0,
  '/stats': 1,
  '/settings': 2,
};

const { t, locale } = useI18n();
const route = useRoute();
const prime = usePrimeVue();
watch(
  locale,
  (lang) => {
    prime.config.locale = lang === 'zh-CN' ? zh_CN : en;
  },
  { immediate: true },
);
const timelineStore = useTimelineStore();
const settingsStore = useSettingsStore();
settingsStore.init();
const sync = useSync();
const desktop = useMediaQuery('(min-width: 768px)');
const { appOffsetStyle, isDraggingApp, isResettingOffset, resetAppOffset, startDraggingApp } =
  useDesktopAppOffset();
const showSyncOnboarding = shallowRef(false);
const scrollPositions: Record<string, number> = {};
const mainContentEl = useTemplateRef<HTMLElement>('mainContentEl');
const pageTransitionName = shallowRef('page-fade');
let appHeightFixTimer: number | undefined;

const {
  pullDistance,
  pullProgress,
  isReady,
  isRefreshing,
  onTouchStart,
  onTouchMove,
  onTouchEnd,
  resetPullRefresh,
} = usePullToRefresh(mainContentEl, {
  disabled: desktop,
  onRefresh: () =>
    new Promise<void>((resolve) => {
      window.setTimeout(() => {
        location.reload();
        resolve();
      }, 360);
    }),
});

const pullIndicatorStyle = computed(() => {
  const progress = pullProgress.value;
  return {
    opacity: Math.min(1, progress * 1.35),
    transform: `scale(${0.72 + progress * 0.28}) rotate(${isReady.value ? 180 : progress * 140}deg)`,
  };
});

function drag(e: PointerEvent) {
  const target = e.target as HTMLElement;
  if (target.closest('.action-bar') && !target.closest('button,a,input,select'))
    startDraggingApp(e);
}

function updateAppHeight() {
  document.documentElement.style.setProperty('--app-height', `${window.innerHeight}px`);
}

function resetDesktopLayout() {
  resetAppOffset();
  window.dispatchEvent(new Event('monthley:reset-desktop-layout'));
}

function restoreScroll() {
  const el = mainContentEl.value;
  if (!el) return;
  el.scrollTo({ top: scrollPositions[route.path] ?? 0, behavior: 'instant' });
}

onMounted(async () => {
  updateAppHeight();
  appHeightFixTimer = window.setTimeout(updateAppHeight, 300);
  window.addEventListener('resize', updateAppHeight);
  document.addEventListener('visibilitychange', updateAppHeight);
  const hasLocal = localStorage.getItem('timeline') !== null;
  timelineStore.init();
  showSyncOnboarding.value =
    !hasLocal && !settingsStore.syncKey && localStorage.getItem('syncOnboardingSkipped') !== 'true';
  await sync.init();
});
onUnmounted(() => {
  window.clearTimeout(appHeightFixTimer);
  window.removeEventListener('resize', updateAppHeight);
  document.removeEventListener('visibilitychange', updateAppHeight);
});
watch(
  locale,
  (lang) => {
    document.title = t('app.title');
    document.documentElement.lang = lang;
  },
  { immediate: true },
);
watchEffect(() => {
  const root = document.documentElement;
  root.dataset.theme = settingsStore.theme;
  root.classList.toggle('dark', settingsStore.isDark);
  const themeColor = document.querySelector('meta[name="theme-color"]');
  themeColor?.setAttribute('content', getComputedStyle(root).getPropertyValue('--paper').trim());
});
watch(
  () => route.path,
  (to, from) => {
    const el = mainContentEl.value;
    if (el && from) scrollPositions[from] = el.scrollTop;

    const toIdx = TAB_ORDER[to];
    const fromIdx = from ? TAB_ORDER[from] : undefined;
    if (toIdx !== undefined && fromIdx !== undefined && toIdx !== fromIdx) {
      pageTransitionName.value = toIdx > fromIdx ? 'page-slide-left' : 'page-slide-right';
    } else {
      pageTransitionName.value = 'page-fade';
    }
  },
);
</script>
<template>
  <MotionConfig reduced-motion="user">
    <div class="book" :class="{ dragging: isDraggingApp, resetting: isResettingOffset }" :style="appOffsetStyle">
      <main
        ref="mainContentEl"
        class="main-content"
        @pointerdown="drag"
        @touchstart="onTouchStart"
        @touchmove="onTouchMove"
        @touchend="onTouchEnd"
        @touchcancel="resetPullRefresh"
      >
        <div
          v-show="pullDistance > 0 || isRefreshing"
          class="pull"
          :style="{ height: pullDistance + 'px' }"
        >
          <motion.div
            class="pull-indicator"
            :animate="{ scale: isReady || isRefreshing ? 1.08 : 1 }"
            :transition="crispSpring"
          >
            <LoaderCircle v-if="isRefreshing" class="pull-spin" />
            <RefreshCw v-else-if="isReady" />
            <ArrowDown v-else :style="pullIndicatorStyle" />
          </motion.div>
        </div>
        <RouterView v-slot="{ Component, route: currentRoute }">
          <Transition :name="pageTransitionName" mode="out-in" @before-enter="restoreScroll">
            <div :key="currentRoute.path" class="route-view">
              <component :is="Component" />
            </div>
          </Transition>
        </RouterView>
      </main>
      <BottomNav />
    </div>
    <DesktopTools v-if="desktop" @reset="resetDesktopLayout" />
    <SyncOnboardingDialog v-if="showSyncOnboarding" v-model="showSyncOnboarding" />
    <FeedbackHost />
  </MotionConfig>
</template>
<style scoped>
.book {
  height: var(--app-height);
  max-width: 720px;
  margin: auto;
  display: flex;
  flex-direction: column;
  background: var(--paper);
  overflow: hidden;
}
.main-content {
  flex: 1;
  overflow-y: auto;
  scrollbar-width: none;
  overscroll-behavior: contain;
  overflow-anchor: none;
}
.main-content::-webkit-scrollbar {
  display: none;
}
.route-view {
  min-height: 100%;
}
.pull {
  display: grid;
  place-items: center;
  overflow: hidden;
  color: var(--accent);
}
.pull-indicator {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--accent-soft) 80%, transparent);
}
.pull-spin {
  animation: spin 0.85s linear infinite;
}
@media (min-width: 768px) {
  .book {
    margin: 18px auto;
    height: calc(var(--app-height) - 36px);
    border-radius: 16px;
    border: 1px solid var(--line);
    box-shadow: var(--shadow);
  }
  .book.resetting {
    transition: transform 280ms var(--ease-sheet);
  }
  .book.dragging {
    transition: none;
  }
  .book :deep(.action-bar) {
    cursor: grab;
    touch-action: none;
    user-select: none;
  }
  .dragging :deep(.action-bar) {
    cursor: grabbing;
  }
}
@media (max-width: 767px) {
  .book {
    max-width: none;
    padding-top: env(safe-area-inset-top);
  }
}
</style>
