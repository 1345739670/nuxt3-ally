import { ref, computed, readonly, onMounted } from 'vue'

export function useA11y() {
  const violationCount = ref(0)
  const report = ref<any>(null)
  const isScanning = ref(false)

  const isAvailable = computed(() => {
    if (typeof window === 'undefined') return false
    return typeof (window as any).__nuxt_a11y_run__ === 'function'
  })

  async function runAxe() {
    if (typeof window === 'undefined') return null
    const fn = (window as any).__nuxt_a11y_run__
    if (typeof fn !== 'function') return null
    return await fn()
  }

  function getResults() { return report.value }
  function getReport() { return report.value }
  function isAvailableFn() { return isAvailable.value }

  onMounted(() => {
    window.addEventListener('message', (event: MessageEvent) => {
      const data = event.data || {}
      if (data.type === 'nuxt-a11y:showViolations') {
        report.value = data.violations
        violationCount.value = data.violations?.length ?? 0
      }
      if (data.type === 'nuxt-a11y:scanRunning') isScanning.value = data.running
    })
  })

  return {
    runAxe, getResults, getReport, isAvailable: isAvailableFn,
    violationCount: readonly(violationCount),
    report: readonly(report),
    isScanning: readonly(isScanning),
  }
}
