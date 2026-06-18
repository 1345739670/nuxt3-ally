<template>
  <span class="impact-badge" :class="impact">
    <svg v-if="impact === 'critical'" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
      <path d="M12 9v4M12 17h.01M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
    </svg>
    <svg v-else-if="impact === 'serious'" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
      <circle cx="12" cy="12" r="10"/>
      <path d="M12 8v4M12 16h.01"/>
    </svg>
    <svg v-else-if="impact === 'moderate'" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
      <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
    </svg>
    <svg v-else width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
      <circle cx="12" cy="12" r="10"/>
      <path d="M12 16v.01M12 8v4"/>
    </svg>
    <span>{{ impact }}</span>
  </span>
</template>

<script setup lang="ts">
defineProps<{ impact: string }>()
</script>

<style scoped>
.impact-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border-radius: var(--radius-full);
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.impact-badge.critical {
  background: var(--impact-critical-bg);
  color: var(--impact-critical-text);
  border: 1px solid var(--impact-critical-border);
}

.impact-badge.serious {
  background: var(--impact-serious-bg);
  color: var(--impact-serious-text);
  border: 1px solid var(--impact-serious-border);
}

.impact-badge.moderate {
  background: var(--impact-moderate-bg);
  color: var(--impact-moderate-text);
  border: 1px solid var(--impact-moderate-border);
}

.impact-badge.minor {
  background: var(--impact-minor-bg);
  color: var(--impact-minor-text);
  border: 1px solid var(--impact-minor-border);
}

.impact-badge.unknown {
  background: rgba(100, 116, 139, 0.15);
  color: #94a3b8;
  border: 1px solid #475569;
}
</style>