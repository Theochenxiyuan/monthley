<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import KeyCard from './KeyCard.vue';
import Modal from '../ui/Modal.vue';
defineProps<{ syncKey: string }>();
const open = defineModel<boolean>({ required: true });
const { t } = useI18n();
</script>
<template>
  <Modal v-model="open" :title="t('sync.qrTitle')" width="380px"
    ><KeyCard :sync-key="syncKey"
  /></Modal>
</template>
