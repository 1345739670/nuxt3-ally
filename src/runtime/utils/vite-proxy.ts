// Vite dev server WebSocket URL — hardcoded, client-side only
const VITE_WS_PORTS = [24678, 3030, 5173]

export async function useViteWebSocket(): Promise<WebSocket | null> {
  for (const port of VITE_WS_PORTS) {
    try {
      const ws = new WebSocket('ws://localhost:' + port)
      await new Promise<void>((resolve, reject) => {
        ws.onopen = () => resolve()
        ws.onerror = () => reject(new Error('failed'))
        setTimeout(() => reject(new Error('timeout')), 3000)
      })
      return ws
    }
    catch {
      continue
    }
  }
  return null
}
