<script setup lang="ts">
import type { Component } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { CalendarCheck, ChartNoAxesColumn, Settings } from '@lucide/vue';
import { LayoutGroup, motion } from 'motion-v';
import { pillSpring, tactilePress } from '@/utils/motion';

interface NavItem {
  name: 'timeline' | 'stats' | 'settings';
  to: string;
  icon: Component;
}

const navItems: NavItem[] = [
  { name: 'timeline', to: '/timeline', icon: CalendarCheck },
  { name: 'stats', to: '/stats', icon: ChartNoAxesColumn },
  { name: 'settings', to: '/settings', icon: Settings },
];

const { t } = useI18n();
const route = useRoute();

function isActive(to: string): boolean {
  return route.path === to || route.path.startsWith(to + '/');
}
</script>

<template>
  <LayoutGroup id="bottom-nav">
    <nav class="navbar">
      <RouterLink
        v-for="item in navItems"
        :key="item.name"
        :to="item.to"
        class="nav-link"
        :class="{ active: isActive(item.to) }"
      >
        <motion.span
          v-if="isActive(item.to)"
          layout-id="nav-active-pill"
          class="nav-pill"
          :transition="pillSpring"
          aria-hidden="true"
        />
        <motion.span class="nav-inner" :while-press="tactilePress">
          <component :is="item.icon" class="nav-icon" />
          <span class="nav-label">{{ t('navigation.' + item.name) }}</span>
        </motion.span>
      </RouterLink>
    </nav>
  </LayoutGroup>
</template>

<style scoped>
.navbar {
  display: flex;
  flex-shrink: 0;
  gap: 8px;
  padding: 7px var(--gutter) calc(7px + env(safe-area-inset-bottom));
  border-top: 1px solid var(--rule);
  background: var(--surface);
}
.nav-link {
  position: relative;
  flex: 1;
  display: flex;
  border-radius: 11px;
  color: var(--muted);
  font-weight: 550;
  font-size: 13px;
  min-height: 44px;
  -webkit-tap-highlight-color: transparent;
}
.nav-pill {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: color-mix(in srgb, var(--accent-soft) 72%, transparent);
  pointer-events: none;
}
.nav-inner {
  position: relative;
  z-index: 1;
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  border-radius: inherit;
}
.nav-icon {
  width: 20px;
  height: 20px;
  transition: transform 200ms var(--ease-out-expo);
}
.nav-link.active {
  color: var(--accent);
}
.nav-link.active .nav-icon {
  transform: translateY(-0.5px);
}
@media (hover: hover) {
  .nav-link:not(.active):hover {
    background: var(--wash);
    color: var(--text);
  }
}
@media (max-width: 540px) {
  .navbar {
    padding: 6px 14px calc(6px + env(safe-area-inset-bottom));
  }
  .nav-link {
    font-size: 12px;
    min-height: 46px;
  }
  .nav-inner {
    flex-direction: column;
    gap: 2px;
  }
}
</style>
