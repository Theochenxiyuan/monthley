import { computed, onUnmounted, shallowRef, toValue, type MaybeRefOrGetter, type Ref } from 'vue';
import { animate } from 'motion-v';
import { sheetSpring } from '@/utils/motion';
import { prefersReducedMotion } from '@/utils/viewTransition';

interface UsePullToRefreshOptions {
  disabled: MaybeRefOrGetter<boolean>;
  threshold?: number;
  maxDistance?: number;
  onRefresh: () => void | Promise<void>;
}

const DEFAULT_THRESHOLD = 62;
const DEFAULT_MAX_DISTANCE = 96;

function setPullRefreshClass(active: boolean) {
  document.documentElement.classList.toggle('pull-refresh-active', active);
}

/**
 * Rubber-band pull-to-refresh composable with spring rebound physics.
 */
export function usePullToRefresh(
  containerRef: Ref<HTMLElement | null>,
  options: UsePullToRefreshOptions,
) {
  const threshold = options.threshold ?? DEFAULT_THRESHOLD;
  const maxDistance = options.maxDistance ?? DEFAULT_MAX_DISTANCE;

  const pullDistance = shallowRef(0);
  const isRefreshing = shallowRef(false);
  const isPulling = shallowRef(false);

  let touchStartY = 0;
  let reboundControls: ReturnType<typeof animate> | null = null;

  const pullProgress = computed(() => Math.min(1, pullDistance.value / threshold));
  const isReady = computed(() => pullDistance.value >= threshold);

  function stopRebound() {
    reboundControls?.stop();
    reboundControls = null;
  }

  function animatePullTo(target: number, onComplete?: () => void) {
    stopRebound();
    if (prefersReducedMotion() || Math.abs(pullDistance.value - target) < 0.5) {
      pullDistance.value = target;
      if (target === 0) setPullRefreshClass(false);
      onComplete?.();
      return;
    }

    reboundControls = animate(pullDistance.value, target, {
      ...sheetSpring,
      onUpdate(latest) {
        pullDistance.value = Math.max(0, latest);
      },
      onComplete() {
        pullDistance.value = target;
        reboundControls = null;
        if (target === 0) setPullRefreshClass(false);
        onComplete?.();
      },
    });
  }

  function resetPullRefresh() {
    isPulling.value = false;
    if (!isRefreshing.value) {
      animatePullTo(0);
    }
  }

  function onTouchStart(e: TouchEvent) {
    const el = containerRef.value;
    if (!el || isRefreshing.value) return;
    const target = e.target as HTMLElement;
    if (
      toValue(options.disabled) ||
      document.querySelector('[role="dialog"],[role="alertdialog"],[role="menu"],[data-pc-name="drawer"],.popup') ||
      target.closest('.entry-item,.action-bar')
    ) {
      return;
    }
    if (el.scrollTop <= 0) {
      stopRebound();
      touchStartY = e.touches[0].clientY;
      isPulling.value = true;
    }
  }

  function onTouchMove(e: TouchEvent) {
    if (!isPulling.value || isRefreshing.value) return;
    const el = containerRef.value;
    if (!el || el.scrollTop > 0) {
      resetPullRefresh();
      return;
    }
    const diff = e.touches[0].clientY - touchStartY;
    if (diff > 0) {
      // Nonlinear rubber-band resistance: smooth initial give, firmer near maxDistance.
      const damped = maxDistance * (1 - Math.exp(-diff / 170));
      pullDistance.value = damped;
      setPullRefreshClass(damped > 4);
    } else {
      pullDistance.value = 0;
      setPullRefreshClass(false);
    }
  }

  function onTouchEnd() {
    if (!isPulling.value) return;
    isPulling.value = false;

    if (pullDistance.value >= threshold && !isRefreshing.value) {
      isRefreshing.value = true;
      setPullRefreshClass(true);
      animatePullTo(threshold);
      Promise.resolve(options.onRefresh()).finally(() => {
        // Keep spinner crisp for a brief settle if the callback resolves without page reload
        window.setTimeout(() => {
          isRefreshing.value = false;
          animatePullTo(0);
        }, 280);
      });
    } else {
      animatePullTo(0);
    }
  }

  onUnmounted(() => {
    stopRebound();
    setPullRefreshClass(false);
  });

  return {
    pullDistance,
    pullProgress,
    isReady,
    isRefreshing,
    isPulling,
    onTouchStart,
    onTouchMove,
    onTouchEnd,
    resetPullRefresh,
  };
}
