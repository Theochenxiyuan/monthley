<script setup lang="ts">
import InputText from '@/volt/InputText.vue';
import Button from '@/volt/Button.vue';
import SecondaryButton from '@/volt/SecondaryButton.vue';
import { computed, shallowRef } from 'vue';
import { useI18n } from 'vue-i18n';
import { Cloud, KeyRound, ScanLine } from '@lucide/vue';
import { notify, askConfirmation } from './ui/feedback';
import { useSettingsStore } from '@/stores/settings';
import { useSync } from '@/composables/useSync';
import { isValidSyncKey } from '@/utils/syncKey';
import SyncKeyScannerDialog from './sync/SyncKeyScannerDialog.vue';
import KeyCard from './sync/KeyCard.vue';
import Modal from './ui/Modal.vue';
const open = defineModel<boolean>({ required: true });
const { t } = useI18n();
const settings = useSettingsStore();
const sync = useSync();
const inputKey = shallowRef('');
const mode = shallowRef<'choice' | 'existing' | 'created'>('choice');
const busy = shallowRef(false);
const scan = shallowRef(false);
const valid = computed(() => isValidSyncKey(inputKey.value));

async function connect(create: boolean) {
  if (busy.value || (!create && !valid.value)) return;
  if (create && !(await askConfirmation(t('sync.generateKey'), t('sync.confirmGenerateKey'))))
    return;
  busy.value = true;
  const previous = settings.syncKey;
  settings.syncKey = create ? sync.generateSyncKey() : inputKey.value;
  try {
    if (create) {
      await sync.push();
      mode.value = 'created';
    } else {
      await sync.pull();
      open.value = false;
    }
    notify.success(t('sync.syncSuccess'));
  } catch (error) {
    settings.syncKey = previous;
    notify.error(sync.getSyncErrorMessage(error));
  } finally {
    busy.value = false;
  }
}
function skip() {
  localStorage.setItem('syncOnboardingSkipped', 'true');
  open.value = false;
}
</script>
<template>
  <Modal v-model="open" :title="t('syncOnboarding.title')" width="414px" locked>
    <div class="stack">
      <template v-if="mode === 'choice'">
        <div class="welcome"><Cloud /></div>
        <p class="muted">{{ t('syncOnboarding.description') }}</p>
        <Button :disabled="busy" :loading="busy" @click="connect(true)">
          <KeyRound />{{ t('syncOnboarding.createNewKey') }}
        </Button>
        <SecondaryButton outlined :disabled="busy" @click="mode = 'existing'">
          {{ t('syncOnboarding.useExistingKey') }}
        </SecondaryButton>
        <SecondaryButton variant="text" :disabled="busy" @click="skip">
          {{ t('syncOnboarding.skip') }}
        </SecondaryButton>
      </template>
      <template v-else-if="mode === 'existing'">
        <p class="muted">{{ t('syncOnboarding.existingDescription') }}</p>
        <InputText
          v-model.trim="inputKey"
          class="field"
          :aria-label="t('sync.syncKey')"
          :placeholder="t('sync.enterKeyPlaceholder')"
          maxlength="32"
          :disabled="busy"
          @keydown.enter="connect(false)"
        />
        <Button :disabled="busy || !valid" :loading="busy" @click="connect(false)">
          {{ t('common.confirm') }}
        </Button>
        <SecondaryButton outlined :disabled="busy" @click="scan = true">
          <ScanLine />{{ t('sync.scanQrCode') }}
        </SecondaryButton>
        <SecondaryButton variant="text" :disabled="busy" @click="mode = 'choice'">
          {{ t('common.cancel') }}
        </SecondaryButton>
      </template>
      <template v-else>
        <p class="muted">{{ t('syncOnboarding.generatedDescription') }}</p>
        <KeyCard :sync-key="settings.syncKey || ''" />
        <Button @click="open = false">{{ t('common.confirm') }}</Button>
      </template>
    </div>
  </Modal>
  <SyncKeyScannerDialog
    v-model="scan"
    @scanned="
      inputKey = $event;
      connect(false);
    "
  />
</template>
<style scoped>
.welcome {
  display: grid;
  place-items: center;
  width: 58px;
  height: 58px;
  border-radius: 16px;
  background: var(--accent-soft);
}
.welcome .lucide {
  width: 30px;
  height: 30px;
  color: var(--accent);
  stroke-width: 1.4;
}
</style>
