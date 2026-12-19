<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useMediaQuery } from '@vueuse/core';
import { useFiltersStore } from '@/stores/filters';
import { entryStatuses, entryTypes } from '@/types/models';
import Drawer from '@/volt/Drawer.vue';
import SelectButton from '@/volt/SelectButton.vue';
import Button from '@/volt/Button.vue';
import SecondaryButton from '@/volt/SecondaryButton.vue';
const open = defineModel<boolean>({ required: true });
const desktop = useMediaQuery('(min-width:768px)');
const { t } = useI18n();
const filters = useFiltersStore();
const types = ref([...filters.activeFilters.type]);
const statuses = ref([...filters.activeFilters.status]);
const typeOptions = computed(() =>
  entryTypes.map((value) => ({ value, label: t('entry.shortTypes.' + value) })),
);
const statusOptions = computed(() =>
  entryStatuses.map((value) => ({ value, label: t('entry.statuses.' + value) })),
);
watch(open, (value) => {
  if (!value) return;
  types.value = [...filters.activeFilters.type];
  statuses.value = [...filters.activeFilters.status];
});
function save() {
  filters.activeFilters = { type: types.value, status: statuses.value };
  open.value = false;
}
</script>
<template>
  <Drawer
    v-model:visible="open"
    :header="t('filters.title')"
    :aria-label="t('filters.title')"
    :position="desktop ? 'left' : 'top'"
    class="filter-drawer"
    :style="{ width: desktop ? '340px' : '100%' }"
    block-scroll
  >
    <div class="stack filters">
      <div>
        <h3 class="label">{{ t('filters.categories') }}</h3>
        <SelectButton
          v-model="types"
          :options="typeOptions"
          option-label="label"
          option-value="value"
          multiple
          :aria-label="t('filters.categories')"
        />
      </div>
      <div>
        <h3 class="label">{{ t('filters.status') }}</h3>
        <SelectButton
          v-model="statuses"
          :options="statusOptions"
          option-label="label"
          option-value="value"
          multiple
          :aria-label="t('filters.status')"
        />
      </div>
      <p class="muted small">{{ t('filters.notes') }}</p>
    </div>
    <template #footer>
      <div class="row foot">
        <SecondaryButton
          :label="t('common.reset')"
          variant="text"
          @click="
            types = [];
            statuses = [];
          "
        />
        <Button :label="t('common.save')" @click="save" />
      </div>
    </template>
  </Drawer>
</template>
<style scoped>
.filters,
.foot {
  max-width: 680px;
  margin-inline: auto;
}
.foot {
  justify-content: flex-end;
}
.filters :deep([role='group']) {
  width: 100%;
}
.filters :deep([data-pc-section='content']) {
  padding-inline: 4px;
  font-size: 14px;
}
</style>
