<script setup lang="ts">
import { nextTick, onMounted, shallowRef } from 'vue';
import { useEventListener, useResizeObserver } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { ArrowUp, ArrowDown } from '@lucide/vue';
import { useTimelineStore } from '@/stores/timeline';
const { t } = useI18n();
const timeline = useTimelineStore();
const atTop = shallowRef(false);
const atBottom = shallowRef(false);
const scroller = shallowRef<HTMLElement | null>(null);
const page = shallowRef<HTMLElement | null>(null);
function update() {
  const el = scroller.value;
  if (!el) return;
  atTop.value = el.scrollTop < 80;
  atBottom.value = el.scrollHeight - el.clientHeight - el.scrollTop < 80;
}
onMounted(() => {
  scroller.value = document.querySelector('.main-content');
  page.value = scroller.value?.querySelector('.page') ?? null;
  update();
});
useEventListener(scroller, 'scroll', update, { passive: true });
useResizeObserver(page, update);
useResizeObserver(scroller, update);
async function earlier() {
  const el = scroller.value;
  if (!el) return;
  const prev = el.scrollHeight;
  timeline.loadMoreUp();
  await nextTick();
  el.scrollTop += el.scrollHeight - prev;
  update();
}
</script>
<template>
  <button v-if="timeline.canLoadUp && atTop" class="btn soft paging up" @click="earlier">
    <ArrowUp />{{ t('timeline.loadEarlier') }}
  </button>
  <button
    v-if="timeline.canLoadDown && atBottom"
    class="btn soft paging down"
    @click="timeline.loadMoreDown"
  >
    <ArrowDown />{{ t('timeline.loadLater') }}
  </button>
</template>
<style scoped>
.paging {
  position: fixed;
  z-index: 12;
  left: 0;
  right: 0;
  margin: auto;
  width: max-content;
  border: 1px solid var(--line);
  box-shadow: var(--shadow);
  font-size: 13px;
  border-radius: 24px;
}
.up {
  top: 78px;
}
.down {
  bottom: calc(70px + env(safe-area-inset-bottom));
}
.pull-refresh-active .up {
  visibility: hidden;
}
@media (max-width: 540px) {
  .up {
    top: calc(65px + env(safe-area-inset-top));
  }
}
</style>
