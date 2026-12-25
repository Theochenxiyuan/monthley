import { onUnmounted, shallowRef, toValue, watch, type MaybeRefOrGetter } from 'vue';
import { animate } from 'motion-v';
import { crispEase } from '@/utils/motion';
import { prefersReducedMotion } from '@/utils/viewTransition';

interface UseAnimatedNumberOptions {
  duration?: number;
  animateOnMount?: boolean;
}

/**
 * Smoothly interpolates an integer display value with crisp ease-out timing.
 * Automatically cancels in-flight animations on rapid updates and respects reduced motion.
 */
export function useAnimatedNumber(
  source: MaybeRefOrGetter<number>,
  options: UseAnimatedNumberOptions = {},
) {
  const { duration = 0.42, animateOnMount = true } = options;
  const initialTarget = Math.round(toValue(source));
  const displayed = shallowRef(
    animateOnMount && !prefersReducedMotion() ? 0 : initialTarget,
  );

  let controls: ReturnType<typeof animate> | null = null;

  watch(
    () => Math.round(toValue(source)),
    (next) => {
      controls?.stop();
      controls = null;

      if (prefersReducedMotion() || displayed.value === next) {
        displayed.value = next;
        return;
      }

      const from = displayed.value;
      controls = animate(from, next, {
        duration,
        ease: crispEase,
        onUpdate(latest) {
          displayed.value = Math.round(latest);
        },
        onComplete() {
          displayed.value = next;
          controls = null;
        },
      });
    },
    { immediate: animateOnMount },
  );

  onUnmounted(() => {
    controls?.stop();
    controls = null;
  });

  return displayed;
}
