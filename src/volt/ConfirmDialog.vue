<template>
    <ConfirmDialog :draggable="false"
        unstyled
        :pt="theme"
        :ptOptions="{
            mergeProps: ptViewMerge
        }"
    >
        <template #container="{ message, acceptCallback, rejectCallback }">
            <div class="flex items-center justify-between shrink-0 p-5">
                <span class="font-semibold text-xl">{{ message.header }}</span>
                <SecondaryButton variant="text" rounded @click="rejectCallback" :aria-label="$t('common.close')">
                    <template #icon>
                        <TimesIcon />
                    </template>
                </SecondaryButton>
            </div>
            <div class="overflow-y-auto pt-0 px-5 pb-5 flex items-center gap-4">
                <ExclamationTriangeIcon class="size-6 shrink-0" />
                {{ message.message }}
            </div>
            <div class="pt-0 px-5 pb-5 flex justify-end gap-2">
                <SecondaryButton autofocus @click="rejectCallback" v-bind="message.rejectProps" size="small" />
                <Button @click="acceptCallback" v-bind="message.acceptProps" size="small" />
            </div>
        </template>
    </ConfirmDialog>
</template>

<script setup lang="ts">
import ExclamationTriangeIcon from '@primevue/icons/exclamationtriangle';
import TimesIcon from '@primevue/icons/times';
import ConfirmDialog, { type ConfirmDialogPassThroughOptions, type ConfirmDialogProps } from 'primevue/confirmdialog';
import { ref } from 'vue';
import Button from './Button.vue';
import SecondaryButton from './SecondaryButton.vue';
import { ptViewMerge } from './utils';

interface Props extends /* @vue-ignore */ ConfirmDialogProps {}
defineProps<Props>();

const theme = ref<ConfirmDialogPassThroughOptions>({
    root: `w-[min(400px,92vw)] max-h-[90%] max-w-screen rounded-xl
        border border-surface-200 dark:border-surface-700
        bg-surface-0 dark:bg-surface-900
        text-surface-700 dark:text-surface-0 shadow-lg`,
    mask: `overlay-mask bg-black/50 fixed top-0 start-0 w-full h-full`,
    transition: {
        enterFromClass: 'opacity-0 scale-[0.95] translate-y-2',
        enterActiveClass: 'transition-[opacity,translate,scale] duration-[210ms] ease-[cubic-bezier(0.22,1,0.36,1)]',
        leaveActiveClass: 'transition-[opacity,translate,scale] duration-[140ms] ease-[cubic-bezier(0.4,0,1,1)]',
        leaveToClass: 'opacity-0 scale-[0.98] translate-y-1'
    }
});
</script>
