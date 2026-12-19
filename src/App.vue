<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref, watch, watchEffect } from 'vue';
import { usePrimeVue } from 'primevue/config';
import { zh_CN } from 'primelocale/js/zh_CN.js';
import { en } from 'primelocale/js/en.js';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useMediaQuery } from '@vueuse/core';
import {
  ArrowDown,
  ChartNoAxesColumn,
  LoaderCircle,
  CalendarCheck,
  RefreshCw,
  Settings,
} from '@lucide/vue';
import { useTimelineStore } from '@/stores/timeline';
import { useSettingsStore } from '@/stores/settings';
import { useSync } from '@/composables/useSync';
import { useDesktopAppOffset } from '@/composables/useDesktopAppOffset';
import SyncOnboardingDialog from '@/components/SyncOnboardingDialog.vue';
import DesktopTools from '@/components/layout/DesktopTools.vue';
import FeedbackHost from '@/components/ui/FeedbackHost.vue';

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
const { appOffsetStyle, isDraggingApp, resetAppOffset, startDraggingApp } = useDesktopAppOffset();
const links = { timeline: CalendarCheck, stats: ChartNoAxesColumn, settings: Settings };
const showSyncOnboarding = ref(false);
const scrollPositions: Record<string, number> = {};
const mainContentEl = ref<HTMLElement | null>(null);

function drag(e: PointerEvent) {
  const target = e.target as HTMLElement;
  if (target.closest('.action-bar') && !target.closest('button,a,input,select'))
    startDraggingApp(e);
}

const pullDistance = ref(0);
const isRefreshing = ref(false);
const PULL_THRESHOLD = 60;
let touchStartY = 0;
let isPulling = false;
let appHeightFixTimer: number | undefined;

function updateAppHeight() {
  document.documentElement.style.setProperty('--app-height', `${window.innerHeight}px`);
}

function setPullRefreshActive(active: boolean) {
  document.documentElement.classList.toggle('pull-refresh-active', active);
}

function resetDesktopLayout() {
  resetAppOffset();
  window.dispatchEvent(new Event('monthley:reset-desktop-layout'));
}

function resetPullRefresh() {
  isPulling = false;
  pullDistance.value = 0;
  setPullRefreshActive(false);
}

function onTouchStart(e: TouchEvent) {
  const el = mainContentEl.value;
  if (!el) return;
  const target = e.target as HTMLElement;
  if (
    desktop.value ||
    document.querySelector('[role="dialog"],[role="alertdialog"],[role="menu"],.popup') ||
    target.closest('.entry-item,.action-bar')
  )
    return;
  if (el.scrollTop <= 0) {
    touchStartY = e.touches[0].clientY;
    isPulling = true;
  }
}

function onTouchMove(e: TouchEvent) {
  if (!isPulling || isRefreshing.value) return;
  const el = mainContentEl.value;
  if (!el || el.scrollTop > 0) {
    resetPullRefresh();
    return;
  }
  const diff = e.touches[0].clientY - touchStartY;
  if (diff > 0) {
    pullDistance.value = Math.min(diff * 0.5, PULL_THRESHOLD + 20);
    setPullRefreshActive(true);
  } else {
    pullDistance.value = 0;
    setPullRefreshActive(false);
  }
}

function onTouchEnd() {
  if (!isPulling) return;
  isPulling = false;
  if (pullDistance.value >= PULL_THRESHOLD && !isRefreshing.value) {
    isRefreshing.value = true;
    setPullRefreshActive(true);
    pullDistance.value = PULL_THRESHOLD;
    setTimeout(() => {
      location.reload();
    }, 400);
  } else {
    resetPullRefresh();
  }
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
    if (!el) return;
    if (from) scrollPositions[from] = el.scrollTop;
    nextTick(() => el.scrollTo({ top: scrollPositions[to] ?? 0 }));
  },
);
</script>
<template>
  <div class="book" :class="{ dragging: isDraggingApp }" :style="appOffsetStyle">
    <main
      ref="mainContentEl"
      class="main-content"
      @pointerdown="drag"
      @touchstart="onTouchStart"
      @touchmove="onTouchMove"
      @touchend="onTouchEnd"
      @touchcancel="resetPullRefresh"
    >
      <div class="pull" :style="{ height: pullDistance + 'px' }">
        <LoaderCircle v-if="isRefreshing" style="animation: spin 1s linear infinite" />
        <RefreshCw v-else-if="pullDistance >= PULL_THRESHOLD" /><ArrowDown v-else />
      </div>
      <RouterView />
    </main>
    <nav class="navbar">
      <RouterLink v-for="(icon, name) in links" :key="name" :to="'/' + name">
        <component :is="icon" />{{ t('navigation.' + name) }}
      </RouterLink>
    </nav>
  </div>
  <DesktopTools v-if="desktop" @reset="resetDesktopLayout" />
  <SyncOnboardingDialog v-if="showSyncOnboarding" v-model="showSyncOnboarding" />
  <FeedbackHost />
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
.pull {
  display: grid;
  place-items: center;
  overflow: hidden;
  color: var(--accent);
}
.navbar {
  display: flex;
  flex-shrink: 0;
  gap: 10px;
  padding: 7px var(--gutter) calc(7px + env(safe-area-inset-bottom));
  border-top: 1px solid var(--rule);
  background: var(--surface);
}
.navbar a {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  border-radius: 9px;
  color: var(--muted);
  font-weight: 550;
  font-size: 13px;
  min-height: 44px;
}
.navbar svg {
  width: 20px;
  height: 20px;
}
.navbar a:hover {
  background: var(--wash);
}
.navbar a.router-link-active {
  color: var(--accent);
}
@media (min-width: 768px) {
  .book {
    margin: 18px auto;
    height: calc(var(--app-height) - 36px);
    border-radius: 16px;
    border: 1px solid var(--line);
    box-shadow: var(--shadow);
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
@media (max-width: 540px) {
  .navbar {
    padding: 7px 14px calc(7px + env(safe-area-inset-bottom));
  }
  .navbar a {
    flex-direction: column;
    gap: 2px;
    font-size: 12px;
    min-height: 46px;
  }
}
</style>
