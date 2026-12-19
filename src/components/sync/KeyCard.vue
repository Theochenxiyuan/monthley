<script setup lang="ts">
import InputText from '@/volt/InputText.vue';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Copy } from '@lucide/vue';
import QrcodeVue from 'qrcode.vue';
import { encodeSyncKeyQrValue } from '@/utils/syncKey';
import { notify } from '../ui/feedback';
const props = defineProps<{ syncKey: string }>();
const { t } = useI18n();
const qrValue = computed(() => encodeSyncKeyQrValue(props.syncKey));
async function copy() {
  try {
    await navigator.clipboard.writeText(props.syncKey);
    notify.success(t('sync.copySuccess'));
  } catch {
    notify.error(t('sync.copyFailed'));
  }
}
</script>
<template>
  <div class="stack">
    <p class="hint">{{ t('sync.qrSecurityWarning') }}</p>
    <div class="qr"><QrcodeVue :value="qrValue" :size="220" level="H" render-as="svg" /></div>
    <div class="between">
      <InputText class="field" :aria-label="t('sync.syncKey')" :model-value="syncKey" readonly />
      <button class="icon-btn" :aria-label="t('journal.copy')" @click="copy"><Copy /></button>
    </div>
  </div>
</template>
<style scoped>
.qr {
  background: white;
  padding: 16px;
  align-self: center;
  display: flex;
  max-width: 100%;
  border: 1px solid var(--line);
  border-radius: 14px;
}
.qr svg {
  max-width: 100%;
  height: auto;
}
</style>
