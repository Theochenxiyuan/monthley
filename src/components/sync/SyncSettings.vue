<script setup lang="ts">
import InputText from '@/volt/InputText.vue';
import SecondaryButton from '@/volt/SecondaryButton.vue';
import Button from '@/volt/Button.vue';
import { computed, shallowRef } from 'vue';
import { useI18n } from 'vue-i18n';
import { Cloud, RefreshCw, Eye, EyeOff, Copy, QrCode, ScanLine, KeyRound } from '@lucide/vue';
import { useSettingsStore } from '@/stores/settings';
import { useSync } from '@/composables/useSync';
import { isValidSyncKey } from '@/utils/syncKey';
import { askConfirmation, notify } from '../ui/feedback';
import SyncKeyQrDialog from './SyncKeyQrDialog.vue';
import SyncKeyScannerDialog from './SyncKeyScannerDialog.vue';
const { t } = useI18n();
const settings = useSettingsStore();
const { isSyncing, generateSyncKey, manualSync, push, pull, getSyncErrorMessage } = useSync();
const editing = shallowRef(false);
const reveal = shallowRef(false);
const input = shallowRef('');
const scan = shallowRef(false);
const qr = shallowRef(false);
const valid = computed(() => isValidSyncKey(input.value));

async function connect(mode: 'new' | 'paste' | 'scan', key = input.value) {
  const previous = settings.syncKey;
  if (mode === 'new') {
    if (!(await askConfirmation(t('sync.generateKey'), t('sync.confirmGenerateKey')))) return;
    key = generateSyncKey();
  } else if (!isValidSyncKey(key)) return;
  if (
    mode === 'scan' &&
    !(await askConfirmation(
      t('sync.scanQrCode'),
      t(previous ? 'sync.confirmReplaceKey' : 'sync.confirmImportKey'),
    ))
  )
    return;
  reveal.value = false;
  settings.syncKey = key;
  try {
    if (mode === 'new') await push();
    else await pull();
    editing.value = false;
    input.value = '';
    notify.success(t(mode === 'scan' ? 'sync.importKeySuccess' : 'sync.syncSuccess'));
  } catch (error) {
    settings.syncKey = previous;
    notify.error(getSyncErrorMessage(error));
  }
}
async function copy() {
  if (!settings.syncKey) return;
  try {
    await navigator.clipboard.writeText(settings.syncKey);
    notify.success(t('sync.copySuccess'));
  } catch {
    notify.error(t('sync.copyFailed'));
  }
}
async function clearKey() {
  if (!(await askConfirmation(t('sync.title'), t('sync.clearKey'), true))) return;
  settings.syncKey = null;
  reveal.value = false;
}
async function showQr() {
  if (await askConfirmation(t('sync.qrTitle'), t('sync.confirmShowQrCode'))) qr.value = true;
}
</script>
<template>
  <section class="panel stack">
    <div class="between">
      <h2 class="row"><Cloud />{{ t('sync.title') }}</h2>
      <SecondaryButton
        v-if="settings.syncKey && !editing"
        class="btn small soft"
        :disabled="isSyncing"
        :loading="isSyncing"
        @click="manualSync"
      >
        <RefreshCw />{{ t('sync.syncNow') }}
      </SecondaryButton>
    </div>
    <template v-if="editing">
      <InputText
        v-model.trim="input"
        class="field"
        :aria-label="t('sync.syncKey')"
        :placeholder="t('sync.enterKeyPlaceholder')"
        :disabled="isSyncing"
        @keydown.enter="valid && !isSyncing && connect('paste')"
      />
      <div class="row">
        <Button :disabled="isSyncing || !valid" @click="connect('paste')">
          {{ t('common.confirm') }}
        </Button>
        <SecondaryButton outlined :disabled="isSyncing" @click="scan = true">
          <ScanLine />{{ t('sync.scanQrCode') }}
        </SecondaryButton>
        <SecondaryButton
          variant="text"
          :disabled="isSyncing"
          @click="
            editing = false;
            input = '';
          "
        >
          {{ t('common.cancel') }}
        </SecondaryButton>
      </div>
    </template>
    <template v-else-if="settings.syncKey">
      <div class="between">
        <InputText
          :type="reveal ? 'text' : 'password'"
          class="field"
          readonly
          :aria-label="t('sync.syncKey')"
          :model-value="settings.syncKey"
        />
        <button
          class="icon-btn"
          :aria-label="t(reveal ? 'journal.hideKey' : 'journal.showKey')"
          @click="reveal = !reveal"
        >
          <EyeOff v-if="reveal" /><Eye v-else />
        </button>
        <button class="icon-btn" :aria-label="t('journal.copy')" @click="copy"><Copy /></button>
      </div>
      <div class="row">
        <SecondaryButton outlined @click="showQr"
          ><QrCode />{{ t('sync.showQrCode') }}</SecondaryButton
        >
        <SecondaryButton
          outlined
          :disabled="isSyncing"
          @click="
            editing = true;
            reveal = false;
          "
        >
          {{ t('sync.useOtherKey') }}
        </SecondaryButton>
        <SecondaryButton class="btn danger" :disabled="isSyncing" @click="clearKey">
          {{ t('sync.clearKey') }}
        </SecondaryButton>
      </div>
    </template>
    <div v-else class="row">
      <Button :disabled="isSyncing" @click="connect('new')">
        <KeyRound />{{ t('sync.generateKey') }}
      </Button>
      <SecondaryButton outlined :disabled="isSyncing" @click="editing = true">
        {{ t('sync.useExistingKey') }}
      </SecondaryButton>
      <SecondaryButton outlined :disabled="isSyncing" @click="scan = true">
        <ScanLine />{{ t('sync.scanQrCode') }}
      </SecondaryButton>
    </div>
  </section>
  <SyncKeyQrDialog v-model="qr" :sync-key="settings.syncKey || ''" />
  <SyncKeyScannerDialog v-model="scan" @scanned="connect('scan', $event)" />
</template>
