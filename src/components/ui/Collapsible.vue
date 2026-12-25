<script setup lang="ts">
import { onUnmounted } from 'vue';
import { animate } from 'motion-v';
import { crispEase } from '@/utils/motion';
import { prefersReducedMotion } from '@/utils/viewTransition';

defineProps<{
  open: boolean;
}>();

let activeAnim: ReturnType<typeof animate> | null = null;
let interruptedHeight: number | null = null;
let interruptedOpacity: number | null = null;

function stopActive() {
  activeAnim?.stop();
  activeAnim = null;
}

function clearStyles(el: HTMLElement) {
  el.style.height = '';
  el.style.opacity = '';
  el.style.overflow = '';
  el.style.willChange = '';
}

function captureCurrent(el: HTMLElement) {
  interruptedHeight = el.offsetHeight;
  const parsed = Number.parseFloat(getComputedStyle(el).opacity);
  interruptedOpacity = Number.isFinite(parsed) ? parsed : 1;
}

function onBeforeEnter(node: Element) {
  const el = node as HTMLElement;
  stopActive();
  if (prefersReducedMotion()) return;
  const startHeight = interruptedHeight ?? 0;
  const startOpacity = interruptedOpacity ?? 0;
  el.style.height = `${startHeight}px`;
  el.style.opacity = String(startOpacity);
  el.style.overflow = 'hidden';
  el.style.willChange = 'height, opacity';
}

function onEnter(node: Element, done: () => void) {
  const el = node as HTMLElement;
  const startHeight = interruptedHeight ?? 0;
  const startOpacity = interruptedOpacity ?? 0;
  interruptedHeight = null;
  interruptedOpacity = null;

  if (prefersReducedMotion()) {
    clearStyles(el);
    done();
    return;
  }

  const targetHeight = el.scrollHeight;
  if (targetHeight <= 0 || Math.abs(targetHeight - startHeight) < 1) {
    clearStyles(el);
    done();
    return;
  }

  activeAnim = animate(
    el,
    { height: [`${startHeight}px`, `${targetHeight}px`], opacity: [startOpacity, 1] },
    {
      duration: 0.24,
      ease: crispEase,
      onComplete() {
        activeAnim = null;
        done();
      },
    },
  );
}

function onAfterEnter(node: Element) {
  clearStyles(node as HTMLElement);
}

function onEnterCancelled(node: Element) {
  const el = node as HTMLElement;
  captureCurrent(el);
  stopActive();
}

function onBeforeLeave(node: Element) {
  const el = node as HTMLElement;
  stopActive();
  if (prefersReducedMotion()) return;
  const startHeight = interruptedHeight ?? el.offsetHeight;
  const startOpacity = interruptedOpacity ?? 1;
  el.style.height = `${startHeight}px`;
  el.style.opacity = String(startOpacity);
  el.style.overflow = 'hidden';
  el.style.willChange = 'height, opacity';
}

function onLeave(node: Element, done: () => void) {
  const el = node as HTMLElement;
  const startHeight = interruptedHeight ?? el.offsetHeight;
  const startOpacity = interruptedOpacity ?? 1;
  interruptedHeight = null;
  interruptedOpacity = null;

  if (prefersReducedMotion()) {
    clearStyles(el);
    done();
    return;
  }

  if (startHeight <= 0) {
    clearStyles(el);
    done();
    return;
  }

  activeAnim = animate(
    el,
    { height: [`${startHeight}px`, '0px'], opacity: [startOpacity, 0] },
    {
      duration: 0.19,
      ease: crispEase,
      onComplete() {
        activeAnim = null;
        done();
      },
    },
  );
}

function onAfterLeave(node: Element) {
  clearStyles(node as HTMLElement);
}

function onLeaveCancelled(node: Element) {
  const el = node as HTMLElement;
  captureCurrent(el);
  stopActive();
}

onUnmounted(stopActive);
</script>

<template>
  <Transition
    :css="false"
    @before-enter="onBeforeEnter"
    @enter="onEnter"
    @after-enter="onAfterEnter"
    @enter-cancelled="onEnterCancelled"
    @before-leave="onBeforeLeave"
    @leave="onLeave"
    @after-leave="onAfterLeave"
    @leave-cancelled="onLeaveCancelled"
  >
    <div v-if="open" class="collapsible">
      <slot />
    </div>
  </Transition>
</template>
