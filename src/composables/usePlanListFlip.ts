import { nextTick, onMounted, onUnmounted, watch, type Ref } from 'vue';
import { prefersReducedMotion } from '@/utils/viewTransition';

interface RelativePos {
  x: number;
  y: number;
}

interface ViewportPos {
  left: number;
  top: number;
  owner: symbol;
  time: number;
}

const FLIP_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';
const FLIP_DURATION = 240;
const CROSS_LIST_DURATION = 280;
const ENTER_DURATION = 210;
const MAX_CROSS_LIST_DISTANCE = 760;
const SNAPSHOT_TTL_MS = 220;

let draggingPlan = false;
let endDragFrame: number | null = null;
const lastKnownViewportRects = new Map<string, ViewportPos>();
const activeAnimations = new WeakMap<HTMLElement, Animation>();

export function beginPlanDrag() {
  if (endDragFrame !== null) {
    cancelAnimationFrame(endDragFrame);
    endDragFrame = null;
  }
  draggingPlan = true;
}

export function endPlanDrag() {
  // Keep FLIP paused until Vue flushes SortableJS's @add/@remove/@change updates.
  nextTick(() => {
    endDragFrame = requestAnimationFrame(() => {
      draggingPlan = false;
      endDragFrame = null;
    });
  });
}

function isElementVisible(el: HTMLElement): boolean {
  if (el.style.display === 'none') return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 || rect.height > 0;
}

function cancelFlip(el: HTMLElement) {
  const running = activeAnimations.get(el);
  if (running) {
    running.cancel();
    activeAnimations.delete(el);
  }
}

function playFlip(el: HTMLElement, keyframes: Keyframe[], duration: number) {
  cancelFlip(el);
  const anim = el.animate(keyframes, {
    duration,
    easing: FLIP_EASING,
  });
  activeAnimations.set(el, anim);
  const cleanup = () => {
    if (activeAnimations.get(el) === anim) {
      activeAnimations.delete(el);
    }
  };
  anim.onfinish = cleanup;
  anim.oncancel = cleanup;
}

function pruneStaleRects(now: number) {
  for (const [id, info] of lastKnownViewportRects) {
    if (now - info.time > SNAPSHOT_TTL_MS) {
      lastKnownViewportRects.delete(id);
    }
  }
}

/**
 * WAAPI-based FLIP layout animation for PlanList.
 *
 * - Uses `flush: 'pre'` / `flush: 'post'` watches on a layout signature so every mutation
 *   (add, delete, reorder, filter, status/title width change, layout mode, cross-month move)
 *   is captured before DOM patch and animated after all child EntryItems settle.
 * - Never writes inline `style.transform` or `style.transition`, keeping SortableJS intact.
 * - Automatically pauses during pointer drag so SortableJS owns live reorder animations.
 */
export function usePlanListFlip(
  getContainer: () => HTMLElement | null,
  signature: Ref<string>,
) {
  const owner = Symbol('plan-list');
  let mounted = false;
  let hasSnapshot = false;
  let prevRelative = new Map<string, RelativePos>();
  let prevAddPos: RelativePos | null = null;

  onMounted(() => {
    mounted = true;
  });

  watch(
    signature,
    () => {
      hasSnapshot = false;
      prevRelative = new Map();
      prevAddPos = null;

      if (!mounted || draggingPlan || prefersReducedMotion()) return;
      const container = getContainer();
      if (!container) return;

      const containerRect = container.getBoundingClientRect();
      const now = performance.now();
      pruneStaleRects(now);

      const plans = container.querySelectorAll<HTMLElement>(':scope > .plan[data-entry]');
      for (const el of plans) {
        const id = el.dataset.entry;
        if (!id || !isElementVisible(el)) continue;
        const rect = el.getBoundingClientRect();
        prevRelative.set(id, {
          x: rect.left - containerRect.left,
          y: rect.top - containerRect.top,
        });
        lastKnownViewportRects.set(id, {
          left: rect.left,
          top: rect.top,
          owner,
          time: now,
        });
      }

      const addButton = container.querySelector<HTMLElement>(':scope > .add-tag, :scope > .add-row');
      if (addButton && isElementVisible(addButton)) {
        const rect = addButton.getBoundingClientRect();
        prevAddPos = {
          x: rect.left - containerRect.left,
          y: rect.top - containerRect.top,
        };
      }

      hasSnapshot = true;
    },
    { flush: 'pre' },
  );

  watch(
    signature,
    () => {
      if (!hasSnapshot || draggingPlan || prefersReducedMotion()) {
        hasSnapshot = false;
        return;
      }
      hasSnapshot = false;

      const container = getContainer();
      if (!container) return;

      const plans = Array.from(container.querySelectorAll<HTMLElement>(':scope > .plan[data-entry]'));
      const addButton = container.querySelector<HTMLElement>(':scope > .add-tag, :scope > .add-row');

      // Cancel in-flight FLIP animations before measuring final resting layout.
      for (const el of plans) cancelFlip(el);
      if (addButton) cancelFlip(addButton);

      const containerRect = container.getBoundingClientRect();
      const now = performance.now();

      for (const el of plans) {
        const id = el.dataset.entry;
        if (!id || !isElementVisible(el)) continue;
        const rect = el.getBoundingClientRect();
        const prev = prevRelative.get(id);

        if (prev) {
          const dx = prev.x - (rect.left - containerRect.left);
          const dy = prev.y - (rect.top - containerRect.top);
          if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
            playFlip(
              el,
              [
                { transform: `translate3d(${dx}px, ${dy}px, 0)` },
                { transform: 'translate3d(0, 0, 0)' },
              ],
              FLIP_DURATION,
            );
          }
          continue;
        }

        // Entry newly appeared in this list: check if it just moved from another list.
        const foreign = lastKnownViewportRects.get(id);
        if (foreign && foreign.owner !== owner && now - foreign.time <= SNAPSHOT_TTL_MS) {
          lastKnownViewportRects.delete(id);
          const dx = foreign.left - rect.left;
          const dy = foreign.top - rect.top;
          const distance = Math.hypot(dx, dy);
          if (distance > 1 && distance <= MAX_CROSS_LIST_DISTANCE) {
            playFlip(
              el,
              [
                { transform: `translate3d(${dx}px, ${dy}px, 0) scale(0.97)`, opacity: 0.72 },
                { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
              ],
              CROSS_LIST_DURATION,
            );
            continue;
          }
        }

        // Freshly created or un-filtered entry: crisp, restrained pop-in.
        playFlip(
          el,
          [
            { opacity: 0, transform: 'scale(0.93)' },
            { opacity: 1, transform: 'scale(1)' },
          ],
          ENTER_DURATION,
        );
      }

      if (addButton && prevAddPos && isElementVisible(addButton)) {
        const rect = addButton.getBoundingClientRect();
        const dx = prevAddPos.x - (rect.left - containerRect.left);
        const dy = prevAddPos.y - (rect.top - containerRect.top);
        if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
          playFlip(
            addButton,
            [
              { transform: `translate3d(${dx}px, ${dy}px, 0)` },
              { transform: 'translate3d(0, 0, 0)' },
            ],
            FLIP_DURATION,
          );
        }
      }
    },
    { flush: 'post' },
  );

  onUnmounted(() => {
    for (const [id, info] of lastKnownViewportRects) {
      if (info.owner === owner) {
        lastKnownViewportRects.delete(id);
      }
    }
  });
}
