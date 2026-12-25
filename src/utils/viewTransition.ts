import { nextTick } from 'vue';

interface ViewTransitionLike {
  finished: Promise<void>;
}

type DocumentWithVT = Document & {
  startViewTransition?: (callback: () => void | Promise<void>) => ViewTransitionLike;
};

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Wraps a reactive DOM update in the native View Transitions API when available,
 * gracefully falling back to a direct update when unsupported or reduced motion is enabled.
 */
export async function runViewTransition(update: () => void | Promise<void>): Promise<void> {
  const doc = document as DocumentWithVT;
  if (!doc.startViewTransition || prefersReducedMotion()) {
    await update();
    return;
  }

  try {
    const transition = doc.startViewTransition(async () => {
      await update();
      await nextTick();
    });
    await transition.finished;
  } catch {
    // Fallback if transition is interrupted or aborted by a subsequent interaction
  }
}

export interface TransitionOrigin {
  x: number;
  y: number;
}

export function getElementCenter(el: Element | null | undefined): TransitionOrigin | undefined {
  if (!el) return undefined;
  const rect = el.getBoundingClientRect();
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
  };
}

/**
 * Runs a crisp circular clip-path reveal for dark/light theme toggling.
 */
export async function runThemeRevealTransition(
  update: () => void | Promise<void>,
  origin?: TransitionOrigin,
): Promise<void> {
  const doc = document as DocumentWithVT;
  if (!doc.startViewTransition || prefersReducedMotion()) {
    await update();
    return;
  }

  const root = document.documentElement;
  const x = origin?.x ?? window.innerWidth / 2;
  const y = origin?.y ?? window.innerHeight / 2;
  const maxRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  );

  root.style.setProperty('--vt-x', `${x}px`);
  root.style.setProperty('--vt-y', `${y}px`);
  root.style.setProperty('--vt-r', `${maxRadius}px`);
  root.classList.add('theme-transition');

  try {
    const transition = doc.startViewTransition(async () => {
      await update();
      await nextTick();
    });
    await transition.finished;
  } catch {
    // Ignore interrupted transitions
  } finally {
    root.classList.remove('theme-transition');
    root.style.removeProperty('--vt-x');
    root.style.removeProperty('--vt-y');
    root.style.removeProperty('--vt-r');
  }
}
