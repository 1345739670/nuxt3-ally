<template>
  <section class="violation-stats-card" :aria-label="`Accessibility violation statistics: ${totalCount} total issues`">
    <header class="stats-header">
      <div class="total-count" :class="{ 'has-issues': totalCount > 0 }">
        <span class="count-number">{{ totalCount }}</span>
        <span class="count-label">{{ totalCount === 1 ? 'Issue' : 'Issues' }}</span>
      </div>

      <div v-if="activeImpact" class="active-filter">
        <span class="filter-label">Filtered by:</span>
        <button
          class="clear-filter"
          :class="activeImpact"
          type="button"
          @click="$emit('filter-impact', null)"
          :aria-label="`Clear ${activeImpact} filter`"
        >
          <span class="filter-impact-name">{{ activeImpact }}</span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      </div>
    </header>

    <div class="impact-grid" role="group" aria-label="Filter by impact level">
      <button
        v-for="impact in impactOrder"
        :key="impact"
        type="button"
        class="impact-card"
        :class="[impact, { active: activeImpact === impact, empty: (statsByImpact[impact] || 0) === 0 }]"
        :disabled="(statsByImpact[impact] || 0) === 0"
        :aria-pressed="activeImpact === impact"
        :aria-label="`Filter by ${impact} impact: ${statsByImpact[impact] || 0} issues`"
        @click="onCardClick(impact)"
      >
        <div class="impact-card-header">
          <ImpactBadge :impact="impact" />
          <span
            v-if="activeImpact === impact"
            class="active-indicator"
            :aria-hidden="true"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
              <path d="M20 6L9 17l-5-5" />
            </svg>
          </span>
        </div>

        <div class="impact-card-body">
          <span class="impact-count">{{ statsByImpact[impact] || 0 }}</span>
          <span class="impact-count-label">
            {{ (statsByImpact[impact] || 0) === 1 ? 'issue' : 'issues' }}
          </span>
        </div>
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import ImpactBadge from './ImpactBadge.vue'

const props = defineProps<{
  statsByImpact: Record<string, number>
  totalCount: number
  activeImpact: string | null
}>()

const emit = defineEmits<{
  (e: 'filter-impact', impact: string | null): void
}>()

const impactOrder: string[] = ['critical', 'serious', 'moderate', 'minor', 'unknown']

function onCardClick(impact: string) {
  // Toggle: clicking the active card clears the filter, otherwise apply it
  if (props.activeImpact === impact) {
    emit('filter-impact', null)
  } else {
    emit('filter-impact', impact)
  }
}
</script>

<style scoped>
.violation-stats-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  padding: var(--space-md) var(--space-lg);
  background: var(--bg-primary);
  border-bottom: 1px solid var(--border-primary);
}

.stats-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
}

.total-count {
  display: flex;
  align-items: baseline;
  gap: var(--space-xs);
}

.count-number {
  font-size: 24px;
  font-weight: 700;
  color: var(--text-muted);
  line-height: 1;
}

.total-count.has-issues .count-number {
  color: var(--impact-critical-text);
}

.count-label {
  font-size: 12px;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.active-filter {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.filter-label {
  font-size: 11px;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.clear-filter {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  padding: 4px 10px;
  border-radius: var(--radius-full);
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  cursor: pointer;
  border: 1px solid transparent;
  transition: all var(--transition-fast);
  font-family: inherit;
}

.clear-filter.critical {
  background: var(--impact-critical-bg);
  color: var(--impact-critical-text);
  border-color: var(--impact-critical-border);
}

.clear-filter.serious {
  background: var(--impact-serious-bg);
  color: var(--impact-serious-text);
  border-color: var(--impact-serious-border);
}

.clear-filter.moderate {
  background: var(--impact-moderate-bg);
  color: var(--impact-moderate-text);
  border-color: var(--impact-moderate-border);
}

.clear-filter.minor {
  background: var(--impact-minor-bg);
  color: var(--impact-minor-text);
  border-color: var(--impact-minor-border);
}

.clear-filter.unknown {
  background: rgba(100, 116, 139, 0.15);
  color: #94a3b8;
  border-color: #475569;
}

.clear-filter:hover {
  filter: brightness(1.1);
  transform: translateY(-1px);
}

.impact-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: var(--space-sm);
}

.impact-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: var(--space-sm);
  padding: var(--space-sm) var(--space-md);
  background: var(--bg-secondary);
  border: 1px solid var(--border-primary);
  border-radius: var(--radius-md);
  cursor: pointer;
  text-align: left;
  font-family: inherit;
  transition: all var(--transition-fast);
  min-height: 72px;
}

.impact-card:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: var(--shadow-sm);
}

.impact-card:focus-visible {
  outline: 2px solid var(--btn-primary-bg);
  outline-offset: 2px;
}

.impact-card:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.impact-card.active {
  border-width: 2px;
  box-shadow: var(--shadow-md);
}

.impact-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-xs);
}

.active-indicator {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  border-radius: var(--radius-full);
  background: currentColor;
}

.active-indicator svg {
  color: var(--bg-primary);
}

.impact-card-body {
  display: flex;
  align-items: baseline;
  gap: var(--space-xs);
}

.impact-count {
  font-size: 20px;
  font-weight: 700;
  line-height: 1;
}

.impact-count-label {
  font-size: 11px;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

/* ── Impact color theming (mirrors ImpactBadge) ──────────────────────── */
.impact-card.critical {
  background: var(--impact-critical-bg);
  border-color: var(--impact-critical-border);
  color: var(--impact-critical-text);
}

.impact-card.serious {
  background: var(--impact-serious-bg);
  border-color: var(--impact-serious-border);
  color: var(--impact-serious-text);
}

.impact-card.moderate {
  background: var(--impact-moderate-bg);
  border-color: var(--impact-moderate-border);
  color: var(--impact-moderate-text);
}

.impact-card.minor {
  background: var(--impact-minor-bg);
  border-color: var(--impact-minor-border);
  color: var(--impact-minor-text);
}

.impact-card.unknown {
  background: rgba(100, 116, 139, 0.15);
  border-color: #475569;
  color: #94a3b8;
}

.impact-card.active.critical {
  background: var(--impact-critical-bg);
  box-shadow: 0 0 0 2px var(--impact-critical-border), var(--shadow-md);
}

.impact-card.active.serious {
  background: var(--impact-serious-bg);
  box-shadow: 0 0 0 2px var(--impact-serious-border), var(--shadow-md);
}

.impact-card.active.moderate {
  background: var(--impact-moderate-bg);
  box-shadow: 0 0 0 2px var(--impact-moderate-border), var(--shadow-md);
}

.impact-card.active.minor {
  background: var(--impact-minor-bg);
  box-shadow: 0 0 0 2px var(--impact-minor-border), var(--shadow-md);
}

.impact-card.active.unknown {
  background: rgba(100, 116, 139, 0.15);
  box-shadow: 0 0 0 2px #475569, var(--shadow-md);
}

.impact-card.empty {
  background: var(--bg-secondary);
  border-color: var(--border-primary);
  color: var(--text-muted);
}

.impact-card.empty .impact-count {
  color: var(--text-muted);
}
</style>
