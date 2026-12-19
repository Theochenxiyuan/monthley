<script setup lang="ts">
import { useTemplateRef } from 'vue';
import Popover from '@/volt/Popover.vue';
import { useMediaQuery } from '@vueuse/core';
import { RotateCcw, Settings, ArrowUpRight } from '@lucide/vue';
import { useI18n } from 'vue-i18n';
import Preferences from './Preferences.vue';
import SyncStatus from './SyncStatus.vue';
defineEmits<{ reset: [] }>();
const { t } = useI18n();
const popover = useTemplateRef('popover');
const quickSettingsButton = useTemplateRef('quickSettingsButton');
function closeAfterSelection(event: KeyboardEvent) {
  if ((event.target as HTMLElement).matches('[role="combobox"][aria-expanded="false"]')) {
    popover.value?.hide();
    quickSettingsButton.value?.focus();
  }
}
const wide = useMediaQuery('(min-width: 880px)');
</script>
<template>
  <aside class="tools">
    <template v-if="wide">
      <SyncStatus />
      <button
        ref="quickSettingsButton"
        class="icon-btn"
        :title="t('settings.quickSettings')"
        :aria-label="t('settings.quickSettings')"
        @click="popover?.toggle($event)"
      >
        <Settings />
      </button>
      <Popover ref="popover" class="popup">
        <div class="stack" @keydown.esc.capture="closeAfterSelection">
          <h3>{{ t('settings.quickSettings') }}</h3>
          <Preferences />
          <RouterLink to="/settings" class="btn soft" @click="popover?.hide()"
            >{{ t('settings.fullSettings') }}<ArrowUpRight
          /></RouterLink>
        </div>
      </Popover>
    </template>
    <button
      class="icon-btn"
      :aria-label="t('unscheduled.resetLayout')"
      :title="t('unscheduled.resetLayout')"
      @click="$emit('reset')"
    >
      <RotateCcw />
    </button>
  </aside>
</template>
<style scoped>
.tools {
  position: fixed;
  top: 18px;
  right: 16px;
  display: flex;
  gap: 2px;
  padding: 4px;
  z-index: 60;
  border-radius: 14px;
}
@media (max-width: 879px) {
  .tools {
    right: 4px;
    padding: 1px;
  }
}
@media (min-width: 880px) and (max-width: 983px) {
  .tools {
    flex-direction: column;
  }
}
</style>
