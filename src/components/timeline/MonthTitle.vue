<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

const props = defineProps<{ date: Date; current?: boolean }>();
const { t, locale } = useI18n();
const label = computed(() =>
  locale.value === 'zh-CN'
    ? props.date.getMonth() + 1
    : props.date.toLocaleDateString(locale.value, { month: 'short' }),
);
</script>

<template>
  <span class="title" :class="{ featured: current }">
    <span class="date">
      {{ label }}<span v-if="locale === 'zh-CN'" class="unit">{{ t('timeline.month') }}</span>
      <template v-if="current">
        <svg class="stroke" viewBox="0 0 94 12" preserveAspectRatio="none" aria-hidden="true">
          <path fill="currentColor" d="M2 4Q30 0 90 1l3 6Q62 6 3 12L0 9l4-2z" />
        </svg>
        <svg
          class="rays"
          viewBox="0 0 24 22"
          aria-hidden="true"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-width="2.7"
          fill="none"
        >
          <path d="M4 10 6 3M10 13l8-7M13 18l8-1" />
        </svg>
      </template>
    </span>
    <span class="year">{{ date.getFullYear() }}</span>
  </span>
</template>

<style scoped>
.title,
.date {
  display: inline-flex;
  align-items: baseline;
  gap: 8px;
  white-space: nowrap;
}
.date {
  position: relative;
  isolation: isolate;
  font-size: 15px;
  font-weight: 650;
  gap: 3px;
  line-height: 1.04;
}
.year {
  color: var(--muted);
  font-size: 12px;
  font-weight: 400;
}
.featured {
  gap: 16px;
}
.featured .date {
  font:
    700 36px/1.04 Arial,
    sans-serif;
  letter-spacing: -1.7px;
  gap: 4px;
}
.featured .unit {
  letter-spacing: 0;
  font-size: 20px;
}
.featured .year {
  font-size: 13px;
}
.stroke {
  position: absolute;
  left: -2px;
  bottom: -3px;
  width: 112%;
  height: 10px;
  transform: rotate(-2deg);
  color: var(--marker);
  z-index: -1;
}
.rays {
  color: var(--accent);
  position: absolute;
  width: 17px;
  right: -14px;
  top: -3px;
}
@media (max-width: 540px) {
  .featured .date {
    font-size: 32px;
  }
  .featured .unit {
    font-size: 18px;
  }
}
</style>
