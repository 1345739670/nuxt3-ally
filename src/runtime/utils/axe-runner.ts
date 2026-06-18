import type { AxeOptions, RunOptions as AxeRunOptions } from 'axe-core'
import type { A11yViolation } from '../types'

const AXE_CDN_URL = 'https://cdn.jsdelivr.net/npm/axe-core@4.10.0/axe.min.js'

/**
 * CSS selectors for elements that should be excluded from accessibility scans.
 * These are injected by dev tooling / browser extensions and are not part of
 * the application's own DOM.
 */
const DEFAULT_EXCLUDE_SELECTORS: string[] = [
  // ── Nuxt DevTools overlay ──────────────────────────────────────────────
  '#nuxt-devtools-container',
  '.nuxt-devtools-label',
  '[id^="nuxt-devtools"]',
  '[class^="nuxt-devtools"]',

  // ── Browser extensions (common) ────────────────────────────────────────
  '[id^="chrome-extension"]',
  '[id^="__lp"]',            // LastPass
  '[data-grammarly]',        // Grammarly
  '[data-grammarly-shadow]', // Grammarly shadow DOM
  '[id^="loom-"]',           // Loom
  '[id^="gorgias-"]',        // Gorgias
  '[data-cypress]',          // Cypress test attributes

  // ── Third-party injected iframes / overlays ────────────────────────────
  'iframe[id^="webpack-"]',
  'iframe[src*="extension://"]',
  'iframe[src*="chrome-extension://"]',
]

export function createAxeRunner(
  config?: { options?: AxeOptions; runOptions?: AxeRunOptions },
  onScanStart?: (running: boolean) => void,
) {
  let isRunning = false
  /** Shared promise so concurrent callers wait for the same scan instead of returning []. */
  let runPromise: Promise<A11yViolation[]> | null = null

  async function ensureAxe() {
    if (typeof window === 'undefined') throw new Error('Server-side')
    if ((window as any).axe) return (window as any).axe
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement('script')
      script.src = AXE_CDN_URL
      script.onload = () => resolve()
      script.onerror = () => reject(new Error('[nuxt3-ally] Failed to load axe-core from CDN'))
      document.head.appendChild(script)
    })
    return (window as any).axe
  }

  async function run(): Promise<A11yViolation[]> {
    // If a scan is already in progress, return the shared promise so
    // concurrent callers (e.g. page:finish + connected handler) get the
    // same results instead of an empty array.
    if (runPromise) return runPromise

    isRunning = true
    onScanStart?.(true)

    runPromise = (async () => {
      try {
        const axe = await ensureAxe()
        const results = await axe.run(
          { exclude: DEFAULT_EXCLUDE_SELECTORS },
          { ...config?.options, ...config?.runOptions } as any,
        )
        return (results.violations || []).map((v: any) => ({
          id: v.id,
          impact: v.impact,
          help: v.help,
          helpUrl: v.helpUrl,
          description: v.description,
          nodes: v.nodes.map((n: any) => ({ target: n.target, html: n.html, failureSummary: n.failureSummary })),
          tags: v.tags || [],
          timestamp: Date.now(),
        }))
      }
      catch (err) {
        console.error('[nuxt3-ally] axe run failed:', err)
        return []
      }
      finally {
        isRunning = false
        onScanStart?.(false)
        runPromise = null
      }
    })()

    return runPromise
  }

  return { run }
}
