<script setup lang="ts">
import { shallowRef, useTemplateRef } from 'vue';
import Popover from '@/volt/Popover.vue';
import Modal from '../ui/Modal.vue';
import { Cloud, RefreshCw } from '@lucide/vue';
import { useI18n } from 'vue-i18n';
import { useSettingsStore } from '@/stores/settings';
import { useTimelineStore } from '@/stores/timeline';
import { useSync } from '@/composables/useSync';
const props = defineProps<{ mobile?: boolean }>();
const popover = useTemplateRef('popover');
const open = shallowRef(false);
function toggle(event: Event) {
  if (props.mobile) {
    open.value = true;
    refresh(true);
  } else if (popover.value && 'toggle' in popover.value) popover.value.toggle(event);
}
async function syncNow() {
  await manualSync();
  open.value = false;
}
const { t, locale } = useI18n();
const settings = useSettingsStore();
const timeline = useTimelineStore();
const { manualSync, isSyncing, refreshCloudUpdatedAt, cloudUpdatedAt, lastSyncedAt } = useSync();
function stamp(date: Date | null) {
  return date?.toLocaleString(locale.value, { dateStyle: 'medium', timeStyle: 'medium' });
}
async function refresh(open: boolean) {
  if (open && settings.syncKey) await refreshCloudUpdatedAt().catch(() => {});
}
</script>
<template>
  <button
    class="icon-btn sync"
    :title="t('sync.statusTitle')"
    :aria-label="t('sync.statusTitle')"
    @click="toggle"
  >
    <Cloud /><i v-if="settings.syncKey" :class="{ busy: isSyncing }" />
  </button>
  <component
    :is="mobile ? Modal : Popover"
    ref="popover"
    v-bind="mobile ? { modelValue: open, title: t('sync.statusTitle') } : { class: 'popup' }"
    @update:model-value="open = $event"
    @show="refresh(true)"
  >
    <div class="stack">
      <div class="between">
        <h3>{{ t(mobile ? 'sync.cloudStatus' : 'sync.statusTitle') }}</h3>
        <span class="muted small">{{
          settings.syncKey ? t('sync.configured') : t('sync.notConfigured')
        }}</span>
      </div>
      <div>
        <div class="label">{{ t('sync.localUpdated') }}</div>
        {{ stamp(timeline.lastUpdated) ?? t('timeline.noRecord') }}
      </div>
      <div>
        <div class="label">{{ t('sync.lastSynced') }}</div>
        {{
          settings.syncKey
            ? (stamp(lastSyncedAt) ?? t('sync.neverSynced'))
            : t('sync.syncNotEnabled')
        }}
      </div>
      <div>
        <div class="label">{{ t('sync.cloudUpdated') }}</div>
        {{
          settings.syncKey
            ? (stamp(cloudUpdatedAt) ?? t('sync.notFetched'))
            : t('sync.syncNotEnabled')
        }}
      </div>
      <div v-if="mobile || settings.syncKey" class="row">
        <button v-if="mobile" class="btn" @click="open = false">{{ t('common.close') }}</button>
        <button
          class="btn primary"
          :disabled="!settings.syncKey || isSyncing"
          :aria-busy="isSyncing"
          @click="syncNow"
        >
          <RefreshCw />{{ t('sync.syncNow') }}
        </button>
      </div>
    </div>
  </component>
</template>
<style scoped>
.sync {
  position: relative;
}
.sync i {
  position: absolute;
  top: 6px;
  right: 6px;
  background: var(--accent);
  border-radius: 50%;
  width: 7px;
  height: 7px;
  transition: background-color 200ms var(--ease-out-expo);
}
.sync i.busy {
  background: var(--amber);
  animation: sync-breathe 1.25s ease-in-out infinite;
}
</style>
