<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Search } from '@lucide/vue';
import { useTimelineStore } from '@/stores/timeline';
import { formatMonth } from '@/utils/dateFormatter';
import { entryIcons } from './ui/entryIcons';
import Drawer from '@/volt/Drawer.vue';
import InputText from '@/volt/InputText.vue';

const open = defineModel<boolean>({ required: true });
const emit = defineEmits<{ select: [id: string, year: number, month: number] }>();
const { t } = useI18n();
const timeline = useTimelineStore();
const text = shallowRef('');
const query = computed(() => text.value.trim().toLowerCase());
watch(open, (value) => {
  if (value) text.value = '';
});
const results = computed(() => {
  if (!query.value) return [];
  return timeline.allMonths
    .flatMap((month) =>
      month.entries
        .filter((e) => e.name.toLowerCase().includes(query.value))
        .map((entry) => ({ entry, month })),
    )
    .slice(0, 50);
});
function choose(result: (typeof results.value)[number] | undefined) {
  if (!result) return;
  open.value = false;
  emit('select', result.entry.id, result.month.year, result.month.month);
}
function parts(name: string) {
  const start = name.toLowerCase().indexOf(query.value);
  return [
    name.slice(0, start),
    name.slice(start, start + query.value.length),
    name.slice(start + query.value.length),
  ];
}
</script>
<template>
  <Drawer
    v-model:visible="open"
    position="top"
    :header="t('search.title')"
    :aria-label="t('search.title')"
    class="search-drawer"
    block-scroll
  >
    <div class="search-wrap">
      <div class="search">
        <Search /><InputText
          v-model="text"
          class="field"
          type="search"
          autofocus
          :placeholder="t('search.placeholder')"
          :aria-label="t('search.title')"
          @keydown.enter.prevent="!$event.isComposing && choose(results[0])"
        />
      </div>
      <p v-if="query" class="muted small" role="status">
        {{
          results.length
            ? t('search.resultCount', { count: results.length })
            : t('search.noResults')
        }}
      </p>
      <button
        v-for="result in results"
        :key="result.entry.id"
        class="result"
        @click="choose(result)"
      >
        <span class="kind" :data-kind="result.entry.type"
          ><component :is="entryIcons[result.entry.type]"
        /></span>
        <span class="name"
          ><span
            v-for="(part, index) in parts(result.entry.name)"
            :key="index"
            :class="{ match: index === 1 }"
            >{{ part }}</span
          ></span
        >
        <span class="muted small">{{ formatMonth(result.month) }}</span>
      </button>
      <p v-if="!query" class="muted small">{{ t('search.hint') }}</p>
    </div>
  </Drawer>
</template>
<style scoped>
.search-wrap {
  max-width: 680px;
  margin: auto;
}
:global(.search-drawer > [data-pc-section='header']) {
  width: min(720px, 100%);
  margin: auto;
}

.search {
  position: relative;
}
.search svg {
  position: absolute;
  top: 14px;
  left: 14px;
  color: var(--muted);
}
.field {
  padding-left: 42px;
}
p {
  margin-top: 14px;
}
.result {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  border-radius: 10px;
  padding: 10px 6px;
  text-align: left;
  transition:
    background-color 150ms var(--ease-out-expo),
    transform 130ms var(--ease-out-expo);
}
.result:hover {
  background: var(--wash);
}
.result:active {
  transform: scale(0.985);
}
.result .name {
  flex: 1;
  overflow-wrap: anywhere;
}
.match {
  color: var(--accent);
  background: var(--accent-soft);
}
</style>
