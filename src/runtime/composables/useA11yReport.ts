import { ref, computed } from 'vue'

export function useA11yReport() {
  const violations = ref<any[]>([])
  const hasIssues = computed(() => violations.value.length > 0)

  async function check() {
    if (typeof window === 'undefined') return null
    const fn = (window as any).__nuxt_a11y_run__
    if (typeof fn !== 'function') return null
    await fn()
  }

  function byImpact(impact: string) {
    return violations.value.filter(v => v.impact === impact)
  }

  function isAvailableFn() {
    return typeof window !== 'undefined' && typeof (window as any).__nuxt_a11y_run__ === 'function'
  }

  return { check, byImpact, violations, hasIssues, isAvailable: isAvailableFn }
}
