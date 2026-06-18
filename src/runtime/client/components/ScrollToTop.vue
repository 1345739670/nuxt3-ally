<template>
  <button
    v-show="visible"
    class="scroll-to-top"
    type="button"
    aria-label="Scroll to top"
    title="Scroll to top"
    @click="scrollToTop"
  >
    <svg
      class="scroll-to-top-icon"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 19V5" />
      <path d="M5 12l7-7 7 7" />
    </svg>
  </button>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

const props = withDefaults(defineProps<{
  threshold?: number
  scrollContainer?: HTMLElement | Window | null
}>(), {
  threshold: 200,
  scrollContainer: null,
})

const visible = ref(false)

function getContainer(): HTMLElement | Window {
  if (props.scrollContainer) return props.scrollContainer
  if (typeof window === 'undefined') return (globalThis as unknown) as Window
  return window
}

function onScroll() {
  const container = getContainer()
  const top = container instanceof Window
    ? window.scrollY || document.documentElement.scrollTop
    : (container as HTMLElement).scrollTop
  visible.value = top > props.threshold
}

function scrollToTop() {
  const container = getContainer()
  container.scrollTo({ top: 0, behavior: 'smooth' })
}

onMounted(() => {
  const container = getContainer()
  container.addEventListener('scroll', onScroll, { passive: true })
  onScroll()
})

onUnmounted(() => {
  const container = getContainer()
  container.removeEventListener('scroll', onScroll)
})
</script>

<style scoped>
.scroll-to-top {
  position: absolute;
  right: var(--space-lg);
  bottom: var(--space-lg);
  width: 40px;
  height: 40px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--btn-primary-bg);
  color: #ffffff;
  border: 1px solid var(--border-primary);
  border-radius: var(--radius-full);
  box-shadow: var(--shadow-md);
  cursor: pointer;
  z-index: 50;
  transition: background var(--transition-fast), transform var(--transition-fast), box-shadow var(--transition-fast);
}

.scroll-to-top:hover {
  background: var(--btn-primary-hover);
  transform: translateY(-1px);
  box-shadow: var(--shadow-lg);
}

.scroll-to-top:focus-visible {
  outline: 2px solid var(--btn-primary-bg);
  outline-offset: 2px;
}

.scroll-to-top:active {
  transform: translateY(0);
}

.scroll-to-top-icon {
  display: block;
}
</style>
