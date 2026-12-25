<script setup lang="ts">
import { useId } from 'vue';
import { useI18n } from 'vue-i18n';
import { Check } from '@lucide/vue';
import { AnimatePresence, LayoutGroup, motion } from 'motion-v';
import { themes, type Theme } from '@/types/theme';
import { crispSpring, pillSpring } from '@/utils/motion';

const selected = defineModel<Theme>({ required: true });
const { t } = useI18n();
const group = useId();
const ringId = `theme-ring-${group}`;
</script>

<template>
  <div class="between theme-picker">
    <div>
      <span :id="group">{{ t('settings.theme') }}</span>
      <div class="current-theme">{{ t('settings.themes.' + selected) }}</div>
    </div>
    <LayoutGroup :id="group">
      <div class="swatches" role="radiogroup" :aria-labelledby="group">
        <label
          v-for="theme in themes"
          :key="theme"
          :data-theme="theme"
          :title="t('settings.themes.' + theme)"
        >
          <input
            v-model="selected"
            type="radio"
            :name="group"
            :value="theme"
            :aria-label="t('settings.themes.' + theme)"
          />
          <span class="swatch">
            <AnimatePresence>
              <motion.span
                v-if="selected === theme"
                key="check"
                class="check-wrap"
                :initial="{ opacity: 0, scale: 0.55 }"
                :animate="{ opacity: 1, scale: 1 }"
                :exit="{ opacity: 0, scale: 0.55 }"
                :transition="crispSpring"
                aria-hidden="true"
              >
                <Check />
              </motion.span>
            </AnimatePresence>
          </span>
          <motion.span
            v-if="selected === theme"
            :layout-id="ringId"
            class="active-ring"
            :transition="pillSpring"
            aria-hidden="true"
          />
        </label>
      </div>
    </LayoutGroup>
  </div>
</template>

<style scoped>
.theme-picker {
  flex-wrap: wrap;
}
.current-theme {
  color: var(--muted);
  font-size: 12px;
}
.swatches {
  display: flex;
}
label {
  position: relative;
  display: grid;
  place-items: center;
  width: 36px;
  height: 38px;
}
input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
  z-index: 2;
}
.swatch {
  position: relative;
  z-index: 1;
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--p-primary-600);
  color: #fff;
  pointer-events: none;
  transition: transform 160ms var(--ease-out-expo);
}
.dark .swatch {
  background: var(--p-primary-300);
  color: var(--p-primary-950);
}
.check-wrap {
  display: grid;
  place-items: center;
}
.swatch svg {
  width: 15px;
  height: 15px;
  stroke-width: 2.8;
}
.active-ring {
  position: absolute;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  border: 2px solid var(--p-primary-400);
  pointer-events: none;
}
@media (hover: hover) {
  input:hover + .swatch {
    transform: scale(1.08);
  }
}
input:active + .swatch {
  transform: scale(0.9);
}
input:focus-visible + .swatch {
  outline: 2px solid var(--ink);
  outline-offset: 3px;
}
</style>
