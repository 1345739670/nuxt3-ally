<template>
  <div class="violation-card" :class="violation.impact">
    <div class="card-header">
      <ImpactBadge :impact="violation.impact" />
      <span class="rule-id">{{ violation.id }}</span>
      <a :href="violation.helpUrl" target="_blank" class="help-link">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3"/>
        </svg>
        Learn more
      </a>
    </div>

    <p class="description">{{ violation.help }}</p>

    <div class="elements-section">
      <div class="elements-header">
        <span class="elements-count">{{ violation.nodes.length }} element(s)</span>
        <button
          v-if="violation.nodes.length > 0"
          class="expand-btn"
          @click="expanded = !expanded"
        >
          {{ expanded ? 'Collapse' : 'Expand' }}
        </button>
      </div>

      <div v-if="expanded" class="elements-list">
        <div
          v-for="(node, i) in displayedNodes"
          :key="i"
          class="element-item"
        >
          <code class="selector" :title="getSelector(node.target)">
            {{ truncateSelector(getSelector(node.target)) }}
          </code>
          <div class="element-actions">
            <button
              @click="$emit('highlight', getSelector(node.target), index + 1)"
              class="action-btn highlight"
              title="Highlight element"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707"/>
              </svg>
            </button>
            <button
              @click="$emit('scroll-to', getSelector(node.target))"
              class="action-btn scroll"
              title="Scroll to element"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 5v14M19 12l-7 7-7-7"/>
              </svg>
            </button>
          </div>
        </div>

        <p v-if="violation.nodes.length > 3" class="more-elements">
          +{{ violation.nodes.length - 3 }} more elements
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import ImpactBadge from './ImpactBadge.vue'

const props = defineProps<{
  violation: any;
  index: number;
  highlightedElements: Set<string>
}>()
defineEmits(['highlight', 'unhighlight', 'scroll-to'])

const expanded = ref(true)

const displayedNodes = computed(() => props.violation.nodes.slice(0, 3))

function getSelector(target: any): string {
  if (Array.isArray(target)) return target.join(' > ')
  return String(target)
}

function truncateSelector(selector: string): string {
  if (selector.length > 60) {
    return selector.substring(0, 60) + '...'
  }
  return selector
}
</script>

<style scoped>
.violation-card {
  background: var(--bg-secondary);
  border: 1px solid var(--border-primary);
  border-radius: var(--radius-lg);
  padding: var(--space-lg);
  margin-bottom: var(--space-sm);
  transition: all var(--transition-fast);
}

.violation-card:hover {
  border-color: var(--border-secondary);
  box-shadow: var(--shadow-sm);
}

.violation-card.critical {
  border-left: 3px solid var(--impact-critical-border);
}

.violation-card.serious {
  border-left: 3px solid var(--impact-serious-border);
}

.violation-card.moderate {
  border-left: 3px solid var(--impact-moderate-border);
}

.violation-card.minor {
  border-left: 3px solid var(--impact-minor-border);
}

.card-header {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  margin-bottom: var(--space-sm);
}

.rule-id {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--text-muted);
  background: var(--bg-tertiary);
  padding: 2px 8px;
  border-radius: var(--radius-sm);
}

.help-link {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-left: auto;
  font-size: 12px;
  color: var(--impact-moderate-text);
  text-decoration: none;
  transition: opacity var(--transition-fast);
}

.help-link:hover {
  opacity: 0.8;
  text-decoration: underline;
}

.description {
  font-size: 13px;
  color: var(--text-secondary);
  margin: 0 0 var(--space-md);
  line-height: 1.5;
}

.elements-section {
  background: var(--bg-primary);
  border-radius: var(--radius-md);
  padding: var(--space-md);
}

.elements-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--space-sm);
}

.elements-count {
  font-size: 11px;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.expand-btn {
  font-size: 11px;
  color: var(--text-muted);
  background: none;
  border: none;
  cursor: pointer;
  padding: 0;
  transition: color var(--transition-fast);
}

.expand-btn:hover {
  color: var(--text-primary);
}

.elements-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.element-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--space-sm);
  background: var(--bg-secondary);
  border-radius: var(--radius-sm);
}

.selector {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--text-secondary);
  background: var(--bg-tertiary);
  padding: 4px 8px;
  border-radius: var(--radius-sm);
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.element-actions {
  display: flex;
  gap: var(--space-xs);
  margin-left: var(--space-sm);
}

.action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-primary);
  border-radius: var(--radius-sm);
  color: var(--text-muted);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.action-btn:hover {
  color: var(--text-primary);
  border-color: var(--border-secondary);
}

.action-btn.highlight:hover {
  color: var(--impact-critical-text);
  border-color: var(--impact-critical-border);
}

.action-btn.scroll:hover {
  color: var(--impact-moderate-text);
  border-color: var(--impact-moderate-border);
}

.more-elements {
  font-size: 11px;
  color: var(--text-muted);
  text-align: center;
  margin: var(--space-sm) 0 0;
  padding-top: var(--space-sm);
  border-top: 1px solid var(--border-primary);
}
</style>