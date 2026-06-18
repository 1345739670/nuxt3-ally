/**
 * DEPRECATED: This thin wrapper is no longer registered.
 *
 * The full runtime pipeline lives in `../plugin.ts` (registered by `module.ts`).
 * That plugin provides the complete $ally API including runAxe, getResults,
 * getLastResults, scan, highlight, unhighlight, reset, and formatSummary.
 *
 * This file is kept for reference only. Do not register it in module.ts.
 */
export default defineNuxtPlugin({
  name: 'nuxt3-ally',
  enforce: 'post',
  setup() {
    const runAxe = async () => {
      if (typeof window === 'undefined') {
        return null
      }
      const fn = (window as any).__ALLY_RUN_AXE__
      if (typeof fn !== 'function') {
        console.warn('[nuxt3-ally] __ALLY_RUN_AXE__ is not available. Is the dev server running and injectAxeRuntime enabled?')
        return null
      }
      return await fn()
    }

    const getLastResults = () => (window as any).__ALLY_AXE_RESULTS__ ?? null

    const formatSummary = (results: any) => {
      if (!results) return 'No results'
      const { violations, passes } = results
      const byImpact = (arr: any[]) =>
        arr.reduce((acc: any, v: any) => {
          acc[v.impact || 'none'] = (acc[v.impact || 'none'] || 0) + 1
          return acc
        }, {})
      return [
        'Violations: ' + violations.length + ' (' + JSON.stringify(byImpact(violations)) + ')',
        'Passes: ' + passes.length,
      ].join(' | ')
    }

    return {
      provide: {
        ally: { runAxe, getLastResults, formatSummary },
      },
    }
  },
})
