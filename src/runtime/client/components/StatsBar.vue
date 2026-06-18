<template>
  <div class="stats-bar">
    <div class="stats-summary">
      <div class="total-count" :class="{ 'has-issues': totalCount > 0 }">
        <span class="count-number">{{ totalCount }}</span>
        <span class="count-label">{{ totalCount === 1 ? 'Issue' : 'Issues' }}</span>
      </div>
    </div>

    <div class="stats-breakdown">
      <div
        v-for="(count, impact) in statsByImpact"
        :key="impact"
        class="impact-stat"
        :class="impact"
      >
        <span class="stat-count">{{ count }}</span>
        <span class="stat-label">{{ impact }}</span>
      </div>
    </div>

    <div v-if="autoScanEnabled" class="auto-scan-indicator">
      <span class="pulse-dot"></span>
      <span>Auto-Scan</span>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  statsByImpact: Record<string, number>
  totalCount: number
  autoScanEnabled: boolean
}>()
</script>

<style scoped>
.stats-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-md) var(--space-lg);
  background: var(--bg-primary);
  border-bottom: 1px solid var(--border-primary);
}

.stats-summary {
  display: flex;
  align-items: center;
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

.stats-breakdown {
  display: flex;
  gap: var(--space-md);
}

.impact-stat {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  padding: var(--space-xs) var(--space-sm);
  border-radius: var(--radius-md);
  font-size: 12px;
}

.impact-stat.critical {
  background: var(--impact-critical-bg);
  color: var(--impact-critical-text);
}

.impact-stat.serious {
  background: var(--impact-serious-bg);
  color: var(--impact-serious-text);
}

.impact-stat.moderate {
  background: var(--impact-moderate-bg);
  color: var(--impact-moderate-text);
}

.impact-stat.minor {
  background: var(--impact-minor-bg);
  color: var(--impact-minor-text);
}

.stat-count {
  font-weight: 600;
}

.stat-label {
  text-transform: capitalize;
}

.auto-scan-indicator {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  font-size: 11px;
  color: var(--text-muted);
}

.pulse-dot {
  width: 6px;
  height: 6px;
  background: var(--success-color);
  border-radius: 50%;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}
</style>