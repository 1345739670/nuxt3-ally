import { existsSync } from 'node:fs'
import { addVitePlugin, useLogger, useNuxt } from '@nuxt/kit'
import { addCustomTab, extendServerRpc, onDevToolsInitialized } from '@nuxt/devtools-kit'
import type { BirpcGroup } from 'birpc'
import type { ModuleOptions } from './module'
import type { Resolver } from '@nuxt/kit'
import type { Nuxt } from 'nuxt/schema'

const DEVTOOLS_UI_ROUTE = '/__nuxt-a11y-client'
const DEVTOOLS_UI_LOCAL_PORT = 3030
const RPC_NAMESPACE = 'nuxt-a11y-rpc'

// ── Types ───────────────────────────────────────────────────────────────────────────

interface ClientFunctions {
  getOptions(): ModuleOptions
  reset(): void
  connected(): void
  enableConstantScanning(): void
  disableConstantScanning(): void
  triggerScan(): void
  highlightElement(selector: string, id?: number, color?: string): void
  unhighlightElement(selector: string): void
  unhighlightAll(): void
  updateElementId(selector: string, id: number): void
  removeElementIdBadge(selector: string): void
  scrollToElement(selector: string): void
}

interface ServerFunctions {
  showViolations(payload: any): void
  scanRunning(running: boolean): void
  constantScanningEnabled(enabled: boolean): void
  routeChanged(route: string): void
  activeTabChanged(payload: any): void
}

// ── useViteWebSocket ───────────────────────────────────────────────────────────

function useViteWebSocket(nuxt: Nuxt = useNuxt()) {
  return new Promise<{ send(event: string, payload?: any): void; on(event: string, fn: (payload: any) => void): void }>((resolve) => {
    nuxt.hooks.hook('vite:serverCreated', (viteServer: any) => {
      resolve(viteServer.ws)
    })
  })
}

// ── setupDevToolsUI ────────────────────────────────────────────────────────────

export function setupDevToolsUI(options: ModuleOptions, moduleResolve: Resolver['resolve'], nuxt: Nuxt = useNuxt()) {
  const clientPath = moduleResolve('./runtime/client')
  const isProductionBuild = existsSync(clientPath)
  const logger = useLogger('nuxt3-ally')

  // ── Vite plugin: serve UI or proxy to dev server ──────────────────────────

  addVitePlugin({
    name: 'nuxt3-ally-devtools-ui',
    config() {
      if (!isProductionBuild) {
        return {
          server: {
            proxy: {
              [`${DEVTOOLS_UI_ROUTE}/_nuxt`]: {
                target: `http://localhost:${DEVTOOLS_UI_LOCAL_PORT}`,
                changeOrigin: true,
                followRedirects: true,
                rewrite: (path: string) => path,
              },
              [DEVTOOLS_UI_ROUTE]: {
                target: `http://localhost:${DEVTOOLS_UI_LOCAL_PORT}${DEVTOOLS_UI_ROUTE}`,
                changeOrigin: true,
                followRedirects: true,
                rewrite: (path: string) => path.replace(DEVTOOLS_UI_ROUTE, ''),
              },
            },
          },
        }
      }
    },
    async configureServer(server) {
      if (isProductionBuild) {
        const sirv = await import('sirv').then(r => r.default || r)
        server.middlewares.use(DEVTOOLS_UI_ROUTE, sirv(clientPath, { dev: true, single: true }))
      }
    },
  })

  // ── DevTools tab ────────────────────────────────────────────────────────────

  addCustomTab({
    name: 'nuxt-a11y',
    title: 'Nuxt a11y',
    icon: 'iconoir:accessibility',
    view: {
      type: 'iframe',
      src: DEVTOOLS_UI_ROUTE,
    },
  }, nuxt)

  // ── RPC: DevTools iframe → Vite WS → page plugin ─────────────────────────

  let isConnected = false
  const viteServerWs = useViteWebSocket(nuxt)

  const rpcPromise = new Promise<BirpcGroup<ServerFunctions, ClientFunctions>>((promiseResolve) => {
    onDevToolsInitialized(async () => {
      const rpc = extendServerRpc<ServerFunctions, ClientFunctions>(RPC_NAMESPACE, {
        getOptions() { return options },
        async reset() {
          const ws = await viteServerWs
          ws.send('nuxt-a11y:reset')
        },
        async connected() {
          const ws = await viteServerWs
          ws.send('nuxt-a11y:connected')
          isConnected = true
          // Flush any broadcasts queued before the iframe connected
          const rpc = await rpcPromise
          flushBroadcasts(rpc)
        },
        async enableConstantScanning() {
          const ws = await viteServerWs
          ws.send('nuxt-a11y:enableConstantScanning')
        },
        async disableConstantScanning() {
          const ws = await viteServerWs
          ws.send('nuxt-a11y:disableConstantScanning')
        },
        async triggerScan() {
          const ws = await viteServerWs
          ws.send('nuxt-a11y:triggerScan')
        },
        async highlightElement(selector: string, id?: number, color?: string) {
          const ws = await viteServerWs
          ws.send('nuxt-a11y:highlightElement', { selector, id, color })
        },
        async unhighlightElement(selector: string) {
          const ws = await viteServerWs
          ws.send('nuxt-a11y:unhighlightElement', selector)
        },
        async unhighlightAll() {
          const ws = await viteServerWs
          ws.send('nuxt-a11y:unhighlightAll')
        },
        async updateElementId(selector: string, id: number) {
          const ws = await viteServerWs
          ws.send('nuxt-a11y:updateElementId', { selector, id })
        },
        async removeElementIdBadge(selector: string) {
          const ws = await viteServerWs
          ws.send('nuxt-a11y:removeElementIdBadge', selector)
        },
        async scrollToElement(selector: string) {
          const ws = await viteServerWs
          ws.send('nuxt-a11y:scrollToElement', selector)
        },
      })
      promiseResolve(rpc)
    })
  })

  // ── Vite WS → DevTools iframe broadcast ───────────────────────────────────
  //
  // Queue broadcasts that arrive before the iframe connects, then flush
  // them once connected(). This prevents the "No accessibility violations
  // found" bug where the page:finish scan completes before the iframe is ready.

  const pendingBroadcasts: Array<{ method: string; payload: any }> = []

  function enqueueBroadcast(method: string, payload: any) {
    // Keep only the latest payload per method to avoid unbounded growth
    const idx = pendingBroadcasts.findIndex(b => b.method === method)
    if (idx >= 0) pendingBroadcasts.splice(idx, 1)
    pendingBroadcasts.push({ method, payload })
  }

  function flushBroadcasts(rpc: BirpcGroup<ServerFunctions, ClientFunctions>) {
    for (const { method, payload } of pendingBroadcasts) {
      ;(rpc.broadcast as any)[method](payload).catch(() => {})
    }
    pendingBroadcasts.length = 0
  }

  function forwardOrQueue(method: string, payload: any) {
    if (!isConnected) { enqueueBroadcast(method, payload); return }
    rpcPromise.then((rpc) => {
      ;(rpc.broadcast as any)[method](payload).catch(() => {})
    })
  }

  viteServerWs.then((ws) => {
    ws.on('nuxt-a11y:showViolations', (payload: any) => { forwardOrQueue('showViolations', payload) })
    ws.on('nuxt-a11y:scanRunning', (payload: boolean) => { forwardOrQueue('scanRunning', payload) })
    ws.on('nuxt-a11y:constantScanningEnabled', (payload: boolean) => { forwardOrQueue('constantScanningEnabled', payload) })
    ws.on('nuxt-a11y:routeChanged', (payload: string) => { forwardOrQueue('routeChanged', payload) })
    ws.on('nuxt-a11y:activeTabChanged', (payload: any) => { forwardOrQueue('activeTabChanged', payload) })
  })

  logger.success('[nuxt3-ally] DevTools registered')
}