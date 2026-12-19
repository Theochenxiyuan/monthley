<script setup lang="ts">
defineProps<{ label: string; value: number }>();
</script>
<template>
  <div class="metric">
    <strong>{{ value }}</strong><span>{{ label }}</span>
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
}
@media (max-width: 540px) {
  .metric {
    font-size: 12px;
  }
}
</style>
