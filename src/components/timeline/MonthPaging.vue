<script setup lang="ts">
import { computed, nextTick } from 'vue';
import { useI18n } from 'vue-i18n';
import { ArrowUp, ArrowDown } from '@lucide/vue';
import { motion } from 'motion-v';
import { useTimelineStore } from '@/stores/timeline';
import { tactilePress } from '@/utils/motion';

const props = defineProps<{
  direction: 'up' | 'down';
}>();

const { t } = useI18n();
const timeline = useTimelineStore();

const visible = computed(() =>
  props.direction === 'up' ? timeline.canLoadUp : timeline.canLoadDown,
);

async function load() {
  if (props.direction === 'down') {
    timeline.loadMoreDown();
    return;
  }
  const scroller = document.querySelector<HTMLElement>('.main-content');
  if (!scroller) {
    timeline.loadMoreUp();
    return;
  }
  const prevHeight = scroller.scrollHeight;
  timeline.loadMoreUp();
  await nextTick();
  scroller.scrollTop += scroller.scrollHeight - prevHeight;
}
</script>
<template>
  <div v-if="visible" class="paging-node" :class="direction">
    <motion.button
      type="button"
      class="btn quiet small paging-btn"
      :while-press="tactilePress"
      @click="load"
    >
      <ArrowUp v-if="direction === 'up'" />
      <ArrowDown v-else />
      <span>{{ direction === 'up' ? t('timeline.loadEarlier') : t('timeline.loadLater') }}</span>
    </motion.button>
  </div>
</template>
<style scoped>
.paging-node {
  --axis: 21px;
  --node-height: 44px;
  position: relative;
  margin-left: var(--axis);
  min-height: var(--node-height);
  display: flex;
  align-items: center;
}
.paging-node.up {
  border-bottom: 1px solid var(--rule);
  padding-bottom: 4px;
}
.paging-node.down {
  border-top: 1px solid var(--rule);
  padding-top: 4px;
}
.paging-node::before,
.paging-node::after {
  content: '';
  position: absolute;
  left: calc(-1 * var(--axis));
  pointer-events: none;
}
.paging-node::before {
  border-left: 1px dashed var(--line);
}
.paging-node.up::before {
  top: calc(var(--node-height) / 2);
  bottom: -1px;
}
.paging-node.down::before {
  top: -1px;
  height: calc(var(--node-height) / 2);
}
.paging-node::after {
  top: calc(var(--node-height) / 2);
  width: 8px;
  height: 8px;
  transform: translate(-45%, -50%);
  border: 1.5px solid var(--dot);
  border-radius: 50%;
  background: var(--paper);
  box-shadow: 0 0 0 3px var(--paper);
}
.paging-node.down::after {
  top: calc(var(--node-height) / 2 + 4px);
}
.paging-node.down::before {
  height: calc(var(--node-height) / 2 + 4px);
}
.paging-btn {
  margin-left: -6px;
  padding: 6px 10px;
  color: var(--muted);
  font-weight: 500;
  gap: 5px;
}
.paging-btn :deep(.lucide) {
  width: 15px;
  height: 15px;
}
@media (max-width: 540px) {
  .paging-node {
    --axis: 16px;
  }
}
</style>
