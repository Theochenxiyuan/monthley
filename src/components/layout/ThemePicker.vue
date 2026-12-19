<script setup lang="ts">
import { useId } from 'vue';
import { useI18n } from 'vue-i18n';
import { Check } from '@lucide/vue';
import { themes, type Theme } from '@/types/theme';

const selected = defineModel<Theme>({ required: true });
const { t } = useI18n();
const group = useId();
</script>

<template>
  <div class="between theme-picker">
    <div>
      <span :id="group">{{ t('settings.theme') }}</span>
      <div class="current-theme">{{ t('settings.themes.' + selected) }}</div>
    </div>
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
          <Check v-if="selected === theme" aria-hidden="true" />
        </span>
      </label>
    </div>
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
}
.swatch {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--p-primary-600);
  color: #fff;
  pointer-events: none;
}
.dark .swatch {
  background: var(--p-primary-300);
  color: var(--p-primary-950);
}
.swatch svg {
  width: 15px;
  height: 15px;
  stroke-width: 2.8;
}
input:checked + .swatch,
input:hover + .swatch {
  outline: 2px solid var(--p-primary-400);
  outline-offset: 2px;
}
input:focus-visible + .swatch {
  outline: 2px solid var(--ink);
  outline-offset: 3px;
}
</style>
