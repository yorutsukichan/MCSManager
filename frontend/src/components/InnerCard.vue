<script setup lang="ts">
import type { FunctionalComponent } from "vue";

const props = defineProps<{
  icon?: FunctionalComponent;
}>();
</script>

<template>
  <div class="inner-card-wrapper">
    <div class="inner-card-container">
      <a-typography-text strong>
        <slot name="title"></slot>
      </a-typography-text>
      <div class="mt-10">
        <a-typography-text>
          <slot name="body"></slot>
        </a-typography-text>

        <div v-if="props.icon" class="bg-icon">
          <component :is="props.icon"></component>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.bg-icon {
  position: absolute;
  right: 12px;
  font-size: 36px;
  bottom: 10px;
  color: var(--ink);
  opacity: 0.05;
  transition: opacity var(--motion-state);
}

.inner-card-wrapper {
  position: relative;
  overflow: hidden;
  border: 1px solid var(--hairline-soft);
  background-color: var(--block-soft);
  padding: 12px;
  cursor: pointer;
  transition:
    background-color var(--motion-state),
    border-color var(--motion-state);
  border-radius: var(--radius-sm);
}

.inner-card-wrapper:hover {
  border-color: var(--hairline);
  background-color: var(--field-strong);
}

.inner-card-wrapper:hover .bg-icon {
  opacity: 0.08;
}
</style>
