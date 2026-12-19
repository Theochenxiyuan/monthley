<script setup lang="ts">
import Dialog from '@/volt/Dialog.vue';
const open = defineModel<boolean>({ required: true });
const props = defineProps<{ title: string; locked?: boolean; width?: string }>();

// PrimeVue Select also consumes Escape when its option list is already closed.
function closeAfterSelection(event: KeyboardEvent) {
  if (
    !props.locked &&
    (event.target as HTMLElement).matches('[role="combobox"][aria-expanded="false"]')
  ) {
    open.value = false;
  }
}
</script>
<template>
  <Dialog
    v-model:visible="open"
    modal
    :header="title"
    :style="{ width: width || '460px', maxWidth: 'calc(100vw - 24px)' }"
    :closable="!locked"
    :close-on-escape="!locked"
    :dismissable-mask="!locked"
    :draggable="false"
    @keydown.esc.capture="closeAfterSelection"
    block-scroll
  >
    <slot />
    <template v-if="$slots.footer" #footer><slot name="footer" /></template>
  </Dialog>
</template>
