<script setup lang="ts">
import { computed, shallowRef, useId, useTemplateRef } from 'vue';
import { onClickOutside, useEventListener } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { Moon, Sun, CircleHelp } from '@lucide/vue';
import { useSettingsStore } from '@/stores/settings';
import ToggleSwitch from '@/volt/ToggleSwitch.vue';
import SelectButton from '@/volt/SelectButton.vue';
import Select from '@/volt/Select.vue';
import ThemePicker from './ThemePicker.vue';
const helpButton = useTemplateRef('helpButton');
const hintId = useId();
const hint = shallowRef(false);
function handleHover(event: PointerEvent) {
  if (event.pointerType === 'mouse') hint.value = event.type === 'pointerenter';
}
onClickOutside(helpButton, () => (hint.value = false));
useEventListener(
  document,
  'keydown',
  (event) => {
    if (!hint.value || event.key !== 'Escape') return;
    event.stopPropagation();
    hint.value = false;
  },
  { capture: true },
);
const { t } = useI18n();
const settings = useSettingsStore();
const layouts = computed(() => [
  { label: t('settings.layoutTags'), value: 'tags' },
  { label: t('settings.layoutList'), value: 'list' },
]);
const languages = [
  { label: '中文', value: 'zh-CN' },
  { label: 'English', value: 'en-US' },
];
const language = computed({
  get: () => settings.language,
  set: (lang: string) => settings.setLanguage(lang),
});
</script>
<template>
  <div class="prefs">
    <div class="between">
      {{ t('settings.language') }}
      <Select
        v-model="language"
        append-to="self"
        :aria-label="t('settings.language')"
        :options="languages"
        option-label="label"
        option-value="value"
        style="width: 140px"
      />
    </div>
    <div class="between">
      {{ t('settings.appearance') }}
      <label class="row"
        ><Moon v-if="settings.isDark" /><Sun v-else />{{
          t(settings.isDark ? 'settings.dark' : 'settings.light')
        }}
        <ToggleSwitch v-model="settings.isDark" :aria-label="t('settings.appearance')" />
      </label>
    </div>
    <ThemePicker v-model="settings.theme" />
    <div class="between layout-row">
      {{ t('settings.planLayout') }}
      <SelectButton
        v-model="settings.planLayout"
        :options="layouts"
        option-label="label"
        option-value="value"
        :allow-empty="false"
        :aria-label="t('settings.planLayout')"
        size="small"
      />
    </div>
    <div class="between expand-row">
      <span>
        {{ t('settings.expandAll') }}
        <button
          ref="helpButton"
          type="button"
          class="help"
          :aria-label="t('settings.expandAllTooltip')"
          @pointerenter="handleHover"
          @pointerleave="handleHover"
          @focus="hint = true"
          @blur="hint = false"
          @click="hint = true"
        >
          <CircleHelp />
        </button>
      </span>
      <span v-show="hint" :id="hintId" role="tooltip" class="help-tip">
        {{ t('settings.expandAllTooltip') }}
      </span>
      <ToggleSwitch
        v-model="settings.expandAll"
        :aria-label="t('settings.expandAll')"
        :aria-describedby="hintId"
      />
    </div>
  </div>
</template>
<style scoped>
.prefs {
  font-size: 14px;
}
.prefs .between {
  padding: 13px 0;
}
.prefs .between + .between {
  border-top: 1px solid var(--rule);
}
.prefs .between:last-child {
  padding-bottom: 0;
}
.layout-row {
  flex-wrap: wrap;
}
.layout-row :deep([data-pc-name='selectbutton']) {
  min-width: 140px;
}
.layout-row :deep([data-pc-section='content']) {
  padding-inline: 8px;
  white-space: nowrap;
}
.expand-row {
  position: relative;
}
.help-tip {
  position: absolute;
  z-index: 1;
  bottom: calc(100% - 6px);
  left: 0;
  width: min(240px, 100%);
  border-radius: 8px;
  background: var(--ink);
  color: var(--paper);
  font-size: 13px;
  padding: 8px 12px;
  box-shadow: var(--shadow);
  pointer-events: none;
}
.help {
  display: inline-grid;
  place-items: center;
  width: 24px;
  height: 24px;
  color: var(--muted);
  vertical-align: middle;
}
.help svg {
  width: 15px;
  height: 15px;
}
</style>
