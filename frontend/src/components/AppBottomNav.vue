<script setup lang="ts">
import { useHeaderMenus } from "@/hooks/useHeaderMenus";
import {
  CloseOutlined,
  MenuOutlined
} from "@ant-design/icons-vue";
import { ref } from "vue";
import { useRoute } from "vue-router";

const route = useRoute();
const { menus, handleToPage } = useHeaderMenus();
const isExpanded = ref(false);

const isActive = (path: string): boolean => {
  if (route.path === path) return true;
  if (path === "/") return false;
  return route.path.startsWith(path + "/");
};

const toggleMenu = () => {
  isExpanded.value = !isExpanded.value;
};

type HeaderMenuItem = (typeof menus.value)[number];
const handleMenuItemClick = (item: HeaderMenuItem) => {
  if (item.meta.onclick) {
    (item.meta.onclick as () => void)();
  } else {
    handleToPage(item.path);
  }
  isExpanded.value = false;
};
</script>

<template>
  <Transition name="fab-backdrop">
    <div v-if="isExpanded" class="fab-backdrop" @click="isExpanded = false" />
  </Transition>

  <div class="fab-container">
    <Transition name="fab-panel">
      <div v-if="isExpanded" class="fab-menu-panel">
        <button
          v-for="item in menus"
          :key="item.path"
          class="fab-menu-item"
          :class="{ 'fab-menu-item--active': isActive(item.path) }"
          @click="handleMenuItemClick(item)"
        >
          <span class="fab-menu-icon-wrap">
            <component :is="item.icon ?? MenuOutlined" class="fab-menu-icon" />
          </span>
        </button>
      </div>
    </Transition>

    <button
      aria-label="Toggle navigation menu"
      class="fab-ball"
      :class="{ 'fab-ball--expanded': isExpanded }"
      @click="toggleMenu"
    >
      <Transition name="fab-icon" mode="out-in">
        <CloseOutlined v-if="isExpanded" class="fab-ball-icon" />
        <MenuOutlined v-else class="fab-ball-icon" />
      </Transition>
    </button>
  </div>
</template>

<style lang="scss" scoped>
.fab-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1001;
  background: var(--scrim);
}

.fab-container {
  position: fixed;
  bottom: 30%;
  right: -30px;
  z-index: 1002;
  display: flex;
  align-items: center;
  gap: 10px;
  pointer-events: none;

  > * {
    pointer-events: auto;
  }
}

// ---- Menu Panel ----

.fab-menu-panel {
  display: flex;
  flex-wrap: wrap;
  flex-direction: row;
  justify-content: start;
  gap: 6px;
  padding: 10px;
  max-width: 196px;
  border-radius: var(--radius-md);
  border: 1px solid var(--hairline);
  background: var(--canvas-soft);
  box-shadow: var(--shadow-modal);
  transform-origin: bottom right;
}

.fab-menu-item {
  display: flex;
  align-items: center;
  justify-content: center;
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  outline: none;
  -webkit-tap-highlight-color: transparent;
}

.fab-menu-icon-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  border-radius: var(--control-radius);
  transition:
    background-color var(--motion-state),
    color var(--motion-state);

  .fab-menu-icon {
    font-size: 20px;
    color: var(--text-muted);
    transition: color var(--motion-state);
  }
}

.fab-menu-item--active .fab-menu-icon-wrap {
  background: var(--ink-active-8);

  .fab-menu-icon {
    font-size: 20px;
    color: var(--ink);
  }
}

.fab-menu-item:not(.fab-menu-item--active):hover .fab-menu-icon-wrap {
  background: var(--ink-hover-5);

  .fab-menu-icon {
    color: var(--ink);
  }
}

// ---- Floating Ball ----

.fab-ball {
  width: 56px;
  height: 70px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--hairline);
  cursor: pointer;
  outline: none;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--canvas-soft);
  box-shadow: var(--shadow-modal);
  transition: background-color var(--motion-state);
  -webkit-tap-highlight-color: transparent;
}

.fab-ball:hover {
  background: var(--field);
}

.fab-ball-icon {
  font-size: 20px;
  color: var(--ink);
}

// ---- Transitions ----

.fab-backdrop-enter-active,
.fab-backdrop-leave-active {
  transition: opacity var(--motion-presence);
}
.fab-backdrop-enter-from,
.fab-backdrop-leave-to {
  opacity: 0;
}

.fab-panel-enter-active,
.fab-panel-leave-active {
  transition:
    opacity var(--motion-presence),
    transform var(--motion-presence);
}
.fab-panel-enter-from,
.fab-panel-leave-to {
  opacity: 0;
  transform: translateY(3px) scale(0.98);
}

.fab-icon-enter-active,
.fab-icon-leave-active {
  transition: opacity var(--motion-state);
}
.fab-icon-enter-from,
.fab-icon-leave-to {
  opacity: 0;
}
</style>
