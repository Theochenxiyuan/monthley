<script setup lang="ts">
import SecondaryButton from '@/volt/SecondaryButton.vue';
import { shallowRef, useTemplateRef } from 'vue';
import { useI18n } from 'vue-i18n';
import { Download, Upload, Trash2, SlidersHorizontal, Archive, TriangleAlert } from '@lucide/vue';
import { useTimelineStore } from '@/stores/timeline';
import { askConfirmation, notify } from '@/components/ui/feedback';
import Preferences from '@/components/layout/Preferences.vue';
import SyncSettings from '@/components/sync/SyncSettings.vue';
const { t } = useI18n();
const timeline = useTimelineStore();
const fileInput = useTemplateRef('fileInput');
const busy = shallowRef(false);
async function backup() {
  busy.value = true;
  try {
    await timeline.exportJSON();
    notify.success(t('settings.exportSuccess'));
  } catch {
    notify.error(t('settings.exportError'));
  } finally {
    busy.value = false;
  }
}
async function restore() {
  const file = fileInput.value?.files?.[0];
  if (!file || !fileInput.value) return;
  fileInput.value.value = '';
  if (!file.name.toLowerCase().endsWith('.json'))
    return notify.error(t('settings.invalidFileType'));
  if (!(await askConfirmation(t('settings.importTimeline'), t('settings.confirmImport')))) return;
  busy.value = true;
  try {
    const result = await timeline.importJSON(file);
    notify.success(
      result.restoredEntryCount > 0
        ? t('settings.importSuccessWithCount', { count: result.restoredEntryCount })
        : t('settings.importNoEntriesRestored', { count: result.importedEntryCount }),
    );
  } catch {
    notify.error(t('settings.importError'));
  } finally {
    busy.value = false;
  }
}
async function clear() {
  if (!(await askConfirmation(t('settings.clearTimeline'), t('settings.confirmClear'), true)))
    return;
  try {
    timeline.clearData();
    timeline.addCurrentMonthIfMissing();
    notify.success(t('settings.clearSuccess'));
  } catch {
    notify.error(t('settings.clearError'));
  }
}
</script>
<template>
  <header class="action-bar">
    <h1>{{ t('settings.title') }}</h1>
  </header>
  <div class="page stack">
    <section class="panel">
      <h2 class="row"><SlidersHorizontal />{{ t('settings.preferences') }}</h2>
      <Preferences />
    </section>
    <SyncSettings />
    <section class="panel stack">
      <h2 class="row"><Archive />{{ t('settings.backupRestore') }}</h2>
      <div class="row">
        <SecondaryButton class="btn soft" :disabled="busy" @click="backup">
          <Download />{{ t('settings.exportTimeline') }}
        </SecondaryButton>
        <SecondaryButton outlined :disabled="busy" @click="fileInput?.click()">
          <Upload />{{ t('settings.importTimeline') }}
        </SecondaryButton>
        <input ref="fileInput" type="file" hidden accept=".json" @change="restore" />
      </div>
      <p class="muted small">{{ t('settings.importWarning') }}</p>
    </section>
    <section class="panel between danger-zone">
      <h2 class="row"><TriangleAlert />{{ t('settings.dangerZone') }}</h2>
      <SecondaryButton class="btn danger" :disabled="busy" @click="clear">
        <Trash2 />{{ t('settings.clearTimeline') }}
      </SecondaryButton>
    </section>
  </div>
</template>
<style scoped>
.page :deep(h2) {
  font-size: 16px;
  color: var(--accent-strong);
}
.danger-zone {
  flex-wrap: wrap;
}
.danger-zone h2 {
  color: var(--red);
}
</style>
