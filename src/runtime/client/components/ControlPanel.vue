<template>
  <section class="control-panel" aria-label="Scan controls">
    <!-- WCAG Level Filter -->
    <div class="wcag-filter" role="group" aria-label="WCAG level filter">
      <button
        v-for="level in wcagLevelGroups"
        :key="level.key"
        type="button"
        class="wcag-filter-btn"
        :class="{ active: isLevelActive(level) }"
        :aria-pressed="isLevelActive(level)"
        :title="`Toggle WCAG ${level.label} rules`"
        @click="toggleLevel(level)"
      >
        {{ level.label }}
      </button>
    </div>

    <!-- Auto-Scan Toggle -->
    <button
      class="btn-icon"
      :class="{ active: autoScanEnabled }"
      :title="autoScanEnabled ? 'Disable Auto-Scan' : 'Enable Auto-Scan'"
      :aria-pressed="autoScanEnabled"
      aria-label="Toggle auto-scan"
      @click="emit('toggle-auto-scan')"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M1 4v6h6M23 20v-6h-6"/>
        <path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 0 1 3.51 15"/>
      </svg>
    </button>

    <!-- Run Scan -->
    <button
      class="btn-primary"
      :disabled="scanning"
      :aria-busy="scanning"
      :title="scanning ? 'Scanning in progress' : 'Run accessibility scan'"
      @click="emit('scan')"
    >
      <svg
        v-if="scanning"
        class="spinner"
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
      >
        <circle cx="12" cy="12" r="10" stroke-dasharray="31.4" stroke-dashoffset="10" />
      </svg>
      <svg v-else width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="11" cy="11" r="8" />
        <path d="m21 21-4.35-4.35" />
      </svg>
      <span>{{ scanning ? 'Scanning...' : 'Scan' }}</span>
    </button>

    <!-- Clear Results -->
    <button
      class="btn-icon"
      title="Clear all results"
      aria-label="Clear all results"
      @click="emit('clear')"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M3 6h18" />
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
        <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        <line x1="10" y1="11" x2="10" y2="17" />
        <line x1="14" y1="11" x2="14" y2="17" />
      </svg>
    </button>
  </section>
</template>

<script setup lang="ts">
interface WcagLevelGroup {
  key: 'a' | 'aa' | 'aaa'
  label: 'A' | 'AA' | 'AAA'
  tags: string[]
}

const wcagLevelGroups: WcagLevelGroup[] = [
  { key: 'a', label: 'A', tags: ['wcag2a', 'wcag21a', 'wcag22a'] },
  { key: 'aa', label: 'AA', tags: ['wcag2aa', 'wcag21aa', 'wcag22aa'] },
  { key: 'aaa', label: 'AAA', tags: ['wcag2aaa', 'wcag21aaa', 'wcag22aaa'] },
]

const props = defineProps<{
  scanning: boolean
  autoScanEnabled: boolean
  wcagFilter: string[]
}>()

const emit = defineEmits<{
  (e: 'scan'): void
  (e: 'clear'): void
  (e: 'toggle-auto-scan'): void
  (e: 'update-wcag-filter', filter: string[]): void
}>()

function isLevelActive(level: WcagLevelGroup): boolean {
  return level.tags.every(tag => props.wcagFilter.includes(tag))
}

function toggleLevel(level: WcagLevelGroup) {
  const active = isLevelActive(level)
  const set = new Set(props.wcagFilter)
  if (active) {
    for (const tag of level.tags) set.delete(tag)
  } else {
    for (const tag of level.tags) set.add(tag)
  }
  emit('update-wcag-filter', Array.from(set))
}
</script>

<style scoped>
.control-panel {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-sm) var(--space-lg);
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border-primary);
}

.wcag-filter {
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-primary);
  border-radius: var(--radius-md);
}

.wcag-filter-btn {
  min-width: 32px;
  height: 28px;
  padding: 0 var(--space-sm);
  background: transparent;
  border: none;
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.02em;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.wcag-filter-btn:hover {
  background: var(--bg-elevated);
  color: var(--text-primary);
}

.wcag-filter-btn.active {
  background: var(--btn-primary-bg);
  color: white;
}

.btn-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-primary);
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.btn-icon:hover {
  background: var(--bg-elevated);
  color: var(--text-primary);
  border-color: var(--border-secondary);
}

.btn-icon.active {
  background: var(--impact-moderate-bg);
  color: var(--impact-moderate-text);
  border-color: var(--impact-moderate-border);
}

.btn-primary {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  padding: var(--space-sm) var(--space-md);
  background: var(--btn-primary-bg);
  border: none;
  border-radius: var(--radius-md);
  color: white;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.btn-primary:hover:not(:disabled) {
  background: var(--btn-primary-hover);
}

.btn-primary:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.spinner {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
</style>
