import { HMR_EVENTS } from '../types'

/**
 * HMR bridge for page-side plugin → Vite WS → server (devtools.ts) → iframe client.
 *
 * Uses Vite's native `import.meta.hot` API: every Vite-served page gets a built-in
 * HMR WebSocket connection. `import.meta.hot.send()` is async-queued when the
 * socket is not yet open, so we don't need to await connection readiness.
 *
 * Reference: https://vitejs.dev/guide/api-hmr.html
 */
export function createHmrBridge() {
  type EventHandler = (...args: any[]) => void
  const handlers: Map<string, Set<EventHandler>> = new Map()

  function broadcast(event: string, ...args: any[]): void {
    if (!import.meta.hot) {
      if (typeof console !== 'undefined') console.warn('[nuxt3-ally] No hot context, message dropped:', event)
      return
    }
    try {
      import.meta.hot.send(event, args.length <= 1 ? args[0] : args)
    }
    catch (err) {
      if (typeof console !== 'undefined') console.debug('[nuxt3-ally] broadcast failed:', err)
    }
  }

  function on(event: string, handler: EventHandler): void {
    if (!import.meta.hot) return
    if (!handlers.has(event)) handlers.set(event, new Set())
    handlers.get(event)!.add(handler)
    import.meta.hot.on(event, (...args: any[]) => {
      handler(...args)
    })
  }

  function off(event: string, handler: EventHandler): void {
    handlers.get(event)?.delete(handler)
  }

  return { broadcast, on, off, HMR_EVENTS }
}
