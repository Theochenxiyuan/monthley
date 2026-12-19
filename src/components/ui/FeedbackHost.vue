<script setup lang="ts">
import { watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';
import ConfirmDialog from '@/volt/ConfirmDialog.vue';
import Toast from '@/volt/Toast.vue';
import { notices, confirmation, finishConfirmation } from './feedback';

const { t } = useI18n();
const confirm = useConfirm();
const toast = useToast();
watch(confirmation, (question) => {
  if (!question) return;
  const cancel = () => finishConfirmation(false);
  confirm.require({
    header: question.title,
    message: question.message,
    acceptProps: { label: t('common.confirm'), class: question.destructive ? 'btn danger' : '' },
    rejectProps: { label: t('common.cancel') },
    accept: () => finishConfirmation(true),
    reject: cancel,
    onHide: cancel,
    blockScroll: true,
  });
});
watch(
  notices,
  (items) => {
    if (!items.length) return;
    for (const { kind, text } of items) {
      toast.add({ severity: kind === 'warning' ? 'warn' : kind, summary: text, life: 3200 });
    }
    notices.value = [];
  },
  { immediate: true, flush: 'post' },
);
</script>
<template>
  <ConfirmDialog />
  <Toast position="top-center" style="max-width: 92vw" />
</template>
