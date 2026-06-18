<template>
  <div class="nuxt-a11y-client">
    <HeaderBar
      :current-route="currentRoute"
    />

    <ControlPanel
      :scanning="scanning"
      :auto-scan-enabled="autoScanEnabled"
      :wcag-filter="wcagFilter"
      @scan="triggerScan"
      @clear="reset"
      @toggle-auto-scan="toggleAutoScan"
      @update-wcag-filter="onWcagFilterChange"
    />

    <ViolationStatsCard
      :stats-by-impact="statsByImpact"
      :total-count="totalViolations"
      :active-impact="activeImpact"
      @filter-impact="onFilterImpact"
    />

    <main ref="mainContentRef" class="main-content">
      <EmptyState v-if="!hasViolations && !loading" />

      <div v-else-if="loading" class="loading-state">
        <div class="loading-spinner"></div>
        <span>Loading accessibility report...</span>
      </div>

      <div v-else class="violations-container">
        <div
          v-for="(items, impact) in violationsByImpact"
          :key="impact"
          class="impact-group"
        >
          <h2 class="impact-title" :class="impact">
            {{ formatImpact(impact) }} Issues
            <span class="count">{{ items.length }}</span>
          </h2>
          <ViolationCard
            v-for="(violation, vi) in items"
            :key="violation.id + violation.route"
            :violation="violation"
            :index="vi"
            :highlighted-elements="highlightedElements"
            @highlight="highlightElement"
            @unhighlight="unhighlightElement"
            @scroll-to="scrollToElement"
          />
        </div>
      </div>

      <ScrollToTop :scroll-container="mainContentRef" />
    </main>
  </div>
</template>

<script setup lang="ts">
/**
 * DEV-ONLY PREVIEW: This Vue component app uses BroadcastChannel for
 * communication and is intended for local development of the DevTools UI.
 *
 * The CANONICAL DevTools UI is the production-built SPA in `index.html`,
 * which uses Birpc RPC through `devtools-utils.ts` for full bidirectional
 * communication with the page plugin.
 *
 * To preview changes to the UI components during development:
 *   1. cd packages/nuxt3-ally && npx nuxi dev src/runtime/client
 *   2. Open the local dev server URL
 *
 * Do NOT rely on this component's BroadcastChannel for production use.
 */
import { ref, computed, onMounted, onUnmounted } from 'vue'
import HeaderBar from './components/HeaderBar.vue'
import ControlPanel from './components/ControlPanel.vue'
import ViolationStatsCard from './components/ViolationStatsCard.vue'
import ViolationCard from './components/ViolationCard.vue'
import EmptyState from './components/EmptyState.vue'
import ScrollToTop from './components/ScrollToTop.vue'

const scanning = ref(false)
const autoScanEnabled = ref(false)
const loading = ref(true)
const violations = ref<any[]>([])
const currentRoute = ref('/')
const highlightedElements = ref(new Set<string>())
const activeImpact = ref<string | null>(null)
const mainContentRef = ref<HTMLElement | null>(null)

// ── WCAG Level Filter ─────────────────────────────────────────────────────
const WCAG_LEVELS = ['wcag2a', 'wcag2aa', 'wcag2aaa', 'wcag21a', 'wcag21aa', 'wcag21aaa', 'wcag22a', 'wcag22aa', 'wcag22aaa'] as const
const WCAG_FILTER_STORAGE_KEY = 'nuxt-a11y-wcag-filter'
const wcagFilter = ref<string[]>([...WCAG_LEVELS])

function initWcagFilter() {
  const stored = localStorage.getItem(WCAG_FILTER_STORAGE_KEY)
  if (!stored) return
  try {
    const parsed = JSON.parse(stored)
    if (Array.isArray(parsed) && parsed.every(t => typeof t === 'string')) {
      wcagFilter.value = parsed.filter(t => WCAG_LEVELS.includes(t as typeof WCAG_LEVELS[number]))
    }
  } catch {
    // ignore malformed storage values
  }
}

function onWcagFilterChange(next: string[]) {
  wcagFilter.value = next
  localStorage.setItem(WCAG_FILTER_STORAGE_KEY, JSON.stringify(next))
}

const CHANNEL_NAME = 'nuxt-a11y-channel'
let bc: BroadcastChannel | null = null

// ── Dark Mode ──────────────────────────────────────────────────────────────
// Theme auto-follows the OS / browser color scheme via matchMedia.
// We toggle `.dark` on <html> so the existing :root.dark CSS variables apply.

function applySystemTheme() {
  if (typeof window === 'undefined' || !window.matchMedia) return
  const dark = window.matchMedia('(prefers-color-scheme: dark)').matches
  document.documentElement.classList.toggle('dark', dark)
}

let mql: MediaQueryList | null = null
let mqlListener: ((e: MediaQueryListEvent) => void) | null = null

const wcagFilteredViolations = computed(() => {
  const active = new Set(wcagFilter.value)
  if (active.size === 0 || active.size === WCAG_LEVELS.length) return violations.value
  return violations.value.filter(v => {
    const tags: string[] = Array.isArray(v?.tags) ? v.tags : []
    return tags.some(t => active.has(t))
  })
})

const filteredViolations = computed(() => {
  const impact = activeImpact.value
  if (!impact) return wcagFilteredViolations.value
  return wcagFilteredViolations.value.filter(v => (v.impact || 'unknown') === impact)
})

function onFilterImpact(impact: string | null) {
  activeImpact.value = impact
}

const violationsByImpact = computed(() => {
  const order = ['critical', 'serious', 'moderate', 'minor', 'unknown']
  const grouped: Record<string, any[]> = {}
  for (const v of filteredViolations.value) {
    const impact = v.impact || 'unknown'
    if (!grouped[impact]) grouped[impact] = []
    grouped[impact].push(v)
  }
  // Sort by impact order
  return Object.fromEntries(
    order.filter(k => grouped[k]).map(k => [k, grouped[k]])
  )
})

const hasViolations = computed(() => filteredViolations.value.length > 0)
const totalViolations = computed(() => filteredViolations.value.length)

const statsByImpact = computed(() => {
  const stats: Record<string, number> = {}
  for (const v of wcagFilteredViolations.value) {
    const impact = v.impact || 'unknown'
    stats[impact] = (stats[impact] || 0) + 1
  }
  return stats
})

function formatImpact(impact: string | number): string {
  return String(impact).charAt(0).toUpperCase() + String(impact).slice(1)
}

function triggerScan() {
  scanning.value = true
  bc?.postMessage({ type: 'nuxt-a11y:triggerScan' })
  setTimeout(function() { scanning.value = false }, 5000)
}

function toggleAutoScan() {
  autoScanEnabled.value = !autoScanEnabled.value
  bc?.postMessage({ type: autoScanEnabled.value ? 'nuxt-a11y:enableConstantScanning' : 'nuxt-a11y:disableConstantScanning' })
}

function reset() {
  bc?.postMessage({ type: 'nuxt-a11y:reset' })
  violations.value = []
  highlightedElements.value = new Set()
  activeImpact.value = null
}

function highlightElement(selector: string, id: number) {
  highlightedElements.value.add(selector)
  bc?.postMessage({ type: 'nuxt-a11y:highlightElement', selector, id, color: '#e53e3e' })
}

function unhighlightElement(selector: string) {
  highlightedElements.value.delete(selector)
  bc?.postMessage({ type: 'nuxt-a11y:unhighlightElement', selector })
}

function scrollToElement(selector: string) {
  bc?.postMessage({ type: 'nuxt-a11y:scrollToElement', selector })
}

function handleMessage(event: MessageEvent) {
  if (!event.data?.type?.startsWith('nuxt-a11y:')) return
  const data = event.data || {}
  if (data.type === 'nuxt-a11y:showViolations' && data.violations) {
    violations.value = data.violations
    currentRoute.value = data.currentRoute || '/'
    loading.value = false
  }
  if (data.type === 'nuxt-a11y:scanRunning') scanning.value = data.running
}

onMounted(() => {
  initWcagFilter()
  applySystemTheme()
  if (typeof window !== 'undefined' && window.matchMedia) {
    mql = window.matchMedia('(prefers-color-scheme: dark)')
    mqlListener = (e) => document.documentElement.classList.toggle('dark', e.matches)
    if (mql.addEventListener) mql.addEventListener('change', mqlListener)
    else mql.addListener(mqlListener) // Safari < 14 fallback
  }
  bc = new BroadcastChannel(CHANNEL_NAME)
  bc.onmessage = handleMessage
  bc.postMessage({ type: 'nuxt-a11y:connected' })
})

onUnmounted(() => {
  bc?.close()
  if (mql && mqlListener) {
    if (mql.removeEventListener) mql.removeEventListener('change', mqlListener)
    else mql.removeListener(mqlListener)
  }
  mql = null
  mqlListener = null
})
</script>

<style>
@import './styles/variables.css';

.nuxt-a11y-client {
  font-family: var(--font-sans);
  background: var(--bg-primary);
  color: var(--text-primary);
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.main-content {
  flex: 1;
  overflow-y: auto;
  padding: var(--space-lg);
}

.violations-container {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

.impact-group {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.impact-title {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
  margin: 0;
}

.impact-title .count {
  padding: 2px 8px;
  border-radius: var(--radius-full);
  font-size: 10px;
}

.impact-title.critical .count {
  background: var(--impact-critical-bg);
  color: var(--impact-critical-text);
}

.impact-title.serious .count {
  background: var(--impact-serious-bg);
  color: var(--impact-serious-text);
}

.impact-title.moderate .count {
  background: var(--impact-moderate-bg);
  color: var(--impact-moderate-text);
}

.impact-title.minor .count {
  background: var(--impact-minor-bg);
  color: var(--impact-minor-text);
}

.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--space-xl);
  color: var(--text-muted);
  gap: var(--space-md);
}

.loading-spinner {
  width: 32px;
  height: 32px;
  border: 3px solid var(--border-primary);
  border-top-color: var(--btn-primary-bg);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Scrollbar styling */
.main-content::-webkit-scrollbar {
  width: 8px;
}

.main-content::-webkit-scrollbar-track {
  background: var(--bg-primary);
}

.main-content::-webkit-scrollbar-thumb {
  background: var(--bg-tertiary);
  border-radius: 4px;
}

.main-content::-webkit-scrollbar-thumb:hover {
  background: var(--border-secondary);
}
</style>
