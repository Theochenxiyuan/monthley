<script setup lang="ts">
import { GripHorizontal, Plus, Sparkles } from '@lucide/vue';
import { useI18n } from 'vue-i18n';
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { useDraggablePanel } from '@/composables/useDraggablePanel';
import { useDesktopAppOffset } from '@/composables/useDesktopAppOffset';
import { useTimelineStore } from '@/stores/timeline';
import { useDialogStore } from '@/stores/dialog';
defineProps<{ busy: boolean }>();
defineEmits<{ schedule: [] }>();
const { t } = useI18n();
const timeline = useTimelineStore();
const dialog = useDialogStore();
const panelRef = ref<HTMLElement | null>(null);
const { offsetX: appOffsetX, resetAppOffset } = useDesktopAppOffset();

const {
  alignToDefaultPosition,
  isDragging,
  isResizing,
  isResetting,
  panelStyle,
  resetLayout,
  startDragging,
  startResizing,
} = useDraggablePanel(panelRef, {
  storageKey: 'unscheduled-panel-position',
  getDefaultPosition: () => ({
    x: window.innerWidth / 2 + appOffsetX.value + 372,
    y: 84,
  }),
  getDefaultSize: () => ({
    width: 220,
    height: Math.min(420, Math.max(window.innerHeight - 168, 260)),
  }),
  minWidth: 180,
  minHeight: 220,
  maxWidth: 360,
});

watch(appOffsetX, () => {
  alignToDefaultPosition();
});

function resetDesktopLayout() {
  resetAppOffset();
  resetLayout();
}

function handleResetDesktopLayout() {
  resetDesktopLayout();
}

onMounted(() => {
  window.addEventListener('monthley:reset-desktop-layout', handleResetDesktopLayout);
});

onUnmounted(() => {
  window.removeEventListener('monthley:reset-desktop-layout', handleResetDesktopLayout);
});
</script>
<template>
  <aside
    ref="panelRef"
    class="floating inbox"
    :class="{ moving: isDragging || isResizing, resetting: isResetting }"
    :style="panelStyle"
  >
    <header @pointerdown="startDragging">
      <GripHorizontal class="grip" />
      <h3>{{ t('unscheduled.title') }}</h3>
      <span>{{ timeline.unscheduledEntries.length }}</span>
      <button
        class="icon-btn ai"
        :disabled="busy || !timeline.unscheduledEntries.length"
        :aria-label="t('unscheduled.aiSchedule')"
        :title="t('unscheduled.aiSchedule')"
        @pointerdown.stop
        @click="$emit('schedule')"
      >
        <Sparkles />
      </button>
      <button
        class="icon-btn"
        :aria-label="t('unscheduled.add')"
        @pointerdown.stop
        @click="dialog.open({ isUnscheduled: true })"
      >
        <Plus />
      </button>
    </header>
    <slot />
    <button
      class="resize"
      :aria-label="t('unscheduled.resize')"
      :title="t('unscheduled.resize')"
      @pointerdown="startResizing"
      @dblclick="resetDesktopLayout"
    >
      <svg
        viewBox="0 0 18 18"
        fill="none"
        stroke="currentColor"
        stroke-linecap="round"
        stroke-width="1.7"
        aria-hidden="true"
      >
        <path d="M2 16 16 2M8 16 16 8M14 16 16 14" />
      </svg>
    </button>
  </aside>
</template>
<style scoped>
.inbox {
  position: fixed;
  z-index: 50;
  container: inbox / inline-size;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 0 14px 21px;
  transition: box-shadow 200ms var(--ease-out-expo);
  animation: panel-fade-in 180ms var(--ease-out-expo) both;
}
.inbox.resetting {
  transition:
    left 280ms var(--ease-sheet),
    top 280ms var(--ease-sheet),
    width 280ms var(--ease-sheet),
    height 280ms var(--ease-sheet),
    box-shadow 200ms var(--ease-out-expo);
}
.inbox.moving {
  user-select: none;
  box-shadow: 0 16px 36px #10183826;
  transition: box-shadow 180ms var(--ease-out-expo);
}
header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 0;
  border-bottom: 1px solid var(--line);
  cursor: grab;
  user-select: none;
  touch-action: none;
}
header:active {
  cursor: grabbing;
}
header > svg {
  color: var(--muted);
}
header h3 {
  white-space: nowrap;
  font-size: 15px;
}
header span {
  font-size: 12px;
  padding: 0 6px;
  border-radius: 6px;
  background: var(--wash);
  color: var(--muted);
}
header .icon-btn.ai {
  margin-left: auto;
}
header .icon-btn {
  margin-left: 0;
  color: var(--accent);
  width: 32px;
}
.resize {
  position: absolute;
  bottom: 0;
  right: 0;
  width: 32px;
  height: 32px;
  padding: 0 8px 8px 0;
  display: grid;
  place-items: end;
  cursor: nwse-resize;
  color: var(--muted);
  touch-action: none;
}
.resize:hover,
.resize:active,
.resize:focus-visible {
  color: var(--accent);
}
.resize svg {
  width: 16px;
  height: 16px;
  pointer-events: none;
}
@container inbox (max-width:212px) {
  .grip {
    display: none;
  }
  header span {
    padding: 0 3px;
  }
  header .icon-btn {
    width: 26px;
  }
  header {
    gap: 4px;
  }
  header h3 {
    font-size: 13px;
  }
}
</style>
