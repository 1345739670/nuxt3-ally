const CHANNEL_NAME = 'nuxt-a11y-tab-tracker'

interface TabStatus { tabId: string; isActive: boolean; totalTabCount: number }

export function createActiveTabTracker(onStatusChange: (status: TabStatus) => void) {
  let myTabId = Math.random().toString(36).slice(2, 10)
  let activeTabId = myTabId
  let totalTabs = 1
  let bc: BroadcastChannel | null = null

  function init() {
    if (typeof window === 'undefined') return
    try {
      bc = new BroadcastChannel(CHANNEL_NAME)
      bc.onmessage = (e) => {
        const data = e.data || {}
        if (data.type === 'register') { totalTabs++; onStatusChange(getStatus()) }
        else if (data.type === 'ping') { if (data.tabId !== myTabId) { totalTabs++; activeTabId = data.tabId } }
      }
      bc.postMessage({ type: 'register', tabId: myTabId })
    }
    catch { /* BroadcastChannel not supported */ }
  }

  function getStatus(): TabStatus { return { tabId: myTabId, isActive: myTabId === activeTabId, totalTabCount: totalTabs } }
  function cleanup() { bc?.close() }

  return { initialize: init, getTabId: () => myTabId, getStatus, cleanup }
}
