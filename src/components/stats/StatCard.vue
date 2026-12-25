<script setup lang="ts">
import { useAnimatedNumber } from '@/composables/useAnimatedNumber';

const props = defineProps<{ label: string; value: number }>();
const animatedValue = useAnimatedNumber(() => props.value);
</script>
<template>
  <div class="metric">
    <strong>{{ animatedValue }}</strong><span>{{ label }}</span>
  </div>
</template>
<style scoped>
.metric {
  display: grid;
  text-align: center;
  gap: 6px;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.2;
  padding: 0 3px;
}
.metric + .metric {
  border-left: 1px solid var(--line);
}
.metric strong {
  font-size: 28px;
  font-weight: 600;
  line-height: 1;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
}
@media (max-width: 540px) {
  .metric {
    font-size: 12px;
  }
}
</style>
