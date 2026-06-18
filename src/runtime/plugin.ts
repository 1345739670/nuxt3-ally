import { defineNuxtPlugin, useRuntimeConfig, useRoute } from '#imports'
import { watch, nextTick } from 'vue'
import type { A11yWindow } from './types'
import { createAxeRunner } from './utils/axe-runner'
import { createViolationManager } from './utils/violation-manager'
import { createScanner } from './utils/scanner'
import { createHmrBridge } from './utils/hmr-bridge'
import { createLogger } from './utils/logger'
import { createHighlighter } from './utils/highlighter'
import { createActiveTabTracker } from './utils/active-tab-tracker'

export default defineNuxtPlugin((nuxtApp) => {
  const config = useRuntimeConfig().public.ally
  const route = useRoute()

  // HMR bridge: page ↔ Vite WS ↔ devtools.ts (Vite plugin on the server) ↔ iframe client
  const hmr = createHmrBridge()
  const logger = createLogger()
  const highlighter = createHighlighter()
  const violationManager = createViolationManager()

  const activeTabTracker = createActiveTabTracker((status) => {
    hmr.broadcast(hmr.HMR_EVENTS.ACTIVE_TAB_CHANGED, status)
  })
  activeTabTracker.initialize()

  const TAB_ID = activeTabTracker.getTabId()

  const axeRunner = createAxeRunner(config?.axe, (isRunning) => {
    hmr.broadcast(hmr.HMR_EVENTS.SCAN_RUNNING, isRunning)
    broadcastPostMessage('nuxt-a11y:scanRunning', { running: isRunning })
  })

  function getCurrentRoute(): string {
    return route.path || route.fullPath || 'unknown'
  }

  async function scanAndBroadcast(alwaysBroadcast = false): Promise<void> {
    const scanRoute = getCurrentRoute()
    const violations = await axeRunner.run()

    if (violations.length > 0) {
      if (config?.logIssues !== false) for (const v of violations) logger.logViolation(v)
      violationManager.processViolations(violations, scanRoute, TAB_ID)
    }

    if (violations.length > 0 || alwaysBroadcast) {
      const payload = {
        violations: violationManager.getAll(TAB_ID).violations,
        currentRoute: getCurrentRoute(),
        tabId: TAB_ID,
      }
      hmr.broadcast(hmr.HMR_EVENTS.SHOW_VIOLATIONS, payload)
      // Also broadcast via postMessage for composables (useA11y, useA11yReport)
      try { window.postMessage({ type: 'nuxt-a11y:showViolations', ...payload }, '*') } catch {}
    }
  }

  function broadcastPostMessage(type: string, payload?: any) {
    try { window.postMessage({ type, ...(payload || {}) }, '*') } catch {}
  }

  const scanner = createScanner(() => { scanAndBroadcast() })

  // HMR event handlers (commands from DevTools via Vite WS)

  hmr.on(hmr.HMR_EVENTS.CONNECTED, async () => {
    hmr.broadcast(hmr.HMR_EVENTS.ACTIVE_TAB_CHANGED, activeTabTracker.getStatus())
    hmr.broadcast(hmr.HMR_EVENTS.ROUTE_CHANGED, getCurrentRoute())
    await scanAndBroadcast(true)
  })

  hmr.on(hmr.HMR_EVENTS.ENABLE_SCANNING, () => {
    scanner.enable()
    hmr.broadcast(hmr.HMR_EVENTS.CONSTANT_SCANNING_ENABLED, true)
  })

  hmr.on(hmr.HMR_EVENTS.DISABLE_SCANNING, () => {
    scanner.disable()
    hmr.broadcast(hmr.HMR_EVENTS.CONSTANT_SCANNING_ENABLED, false)
  })

  hmr.on(hmr.HMR_EVENTS.TRIGGER_SCAN, async () => {
    await scanAndBroadcast(true)
  })

  hmr.on(hmr.HMR_EVENTS.RESET, () => {
    violationManager.reset(TAB_ID)
    highlighter.unhighlightAll()
    hmr.broadcast(hmr.HMR_EVENTS.SHOW_VIOLATIONS, { violations: [], currentRoute: getCurrentRoute(), tabId: TAB_ID })
    broadcastPostMessage('nuxt-a11y:showViolations', { violations: [], currentRoute: getCurrentRoute(), tabId: TAB_ID })
  })

  hmr.on(hmr.HMR_EVENTS.HIGHLIGHT_ELEMENT, (payload: { selector: string; id?: number; color?: string }) => {
    highlighter.highlightElement(payload.selector, payload.id, payload.color)
  })

  hmr.on(hmr.HMR_EVENTS.UNHIGHLIGHT_ELEMENT, (selector: string) => {
    highlighter.unhighlightElement(selector)
  })

  hmr.on(hmr.HMR_EVENTS.UNHIGHLIGHT_ALL, () => {
    highlighter.unhighlightAll()
  })

  hmr.on(hmr.HMR_EVENTS.UPDATE_ELEMENT_ID, (payload: { selector: string; id: number }) => {
    highlighter.updateElementId(payload.selector, payload.id)
  })

  hmr.on(hmr.HMR_EVENTS.REMOVE_ELEMENT_ID_BADGE, (selector: string) => {
    highlighter.removeElementIdBadge(selector)
  })

  hmr.on(hmr.HMR_EVENTS.SCROLL_TO_ELEMENT, (selector: string) => {
    highlighter.scrollToElement(selector)
  })

  // Route change handling

  watch(() => route.path, async (newPath, oldPath) => {
    if (newPath !== oldPath) {
      highlighter.unhighlightAll()
      hmr.broadcast(hmr.HMR_EVENTS.ROUTE_CHANGED, newPath)
      broadcastPostMessage('nuxt-a11y:routeChanged', { route: newPath })
      await new Promise(resolve => setTimeout(resolve, 150))
    }
  })

  // Page lifecycle

  nuxtApp.hook('page:finish', async () => {
    await nextTick()
    await new Promise(resolve => setTimeout(resolve, 100))
    await scanAndBroadcast(true)
  })

  // Global window API (for debugging / external triggers)

  if (typeof window !== 'undefined') {
    const win = window as A11yWindow & { __ALLY_RUN_AXE__?: () => Promise<void>; __ALLY_AXE_RESULTS__?: any }
    win.__nuxt_a11y_run__ = () => scanAndBroadcast(true)
    win.__nuxt_a11y_enableConstantScanning__ = () => scanner.enable()
    win.__nuxt_a11y_disableConstantScanning__ = () => scanner.disable()
    win.__nuxt_a11y_highlightElement__ = (s, id, c) => highlighter.highlightElement(s, id, c)
    win.__nuxt_a11y_unhighlightElement__ = (s) => highlighter.unhighlightElement(s)
    win.__nuxt_a11y_unhighlightAll__ = () => highlighter.unhighlightAll()
    // Deprecated aliases for backward compatibility
    win.__ALLY_RUN_AXE__ = () => scanAndBroadcast(true)

    window.addEventListener('beforeunload', () => {
      activeTabTracker.cleanup()
    })
  }

  return {
    provide: {
      ally: {
        runAxe: () => scanAndBroadcast(true),
        getResults: () => violationManager.getAll(TAB_ID),
        getLastResults: () => violationManager.getAll(TAB_ID),
        scan: () => scanAndBroadcast(true),
        highlight: (s: string, id?: number) => highlighter.highlightElement(s, id),
        unhighlight: (s: string) => highlighter.unhighlightElement(s),
        reset: () => { violationManager.reset(TAB_ID); highlighter.unhighlightAll() },
        formatSummary: (results?: any) => {
          const data = results || violationManager.getAll(TAB_ID)
          if (!data) return 'No results'
          const violations = data.violations || []
          const byImpact = violations.reduce((acc: Record<string, number>, v: any) => {
            acc[v.impact || 'none'] = (acc[v.impact || 'none'] || 0) + 1
            return acc
          }, {} as Record<string, number>)
          return [
            'Violations: ' + violations.length + ' (' + JSON.stringify(byImpact) + ')',
            'Passes: ' + (data.passes?.length ?? 'N/A'),
          ].join(' | ')
        },
      },
    },
  }
})
