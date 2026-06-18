type ScanCallback = () => void | Promise<void>
const DEBOUNCE_MS = 500

export function createScanner(onScan: ScanCallback) {
  let enabled = false
  let debounceTimer: ReturnType<typeof setTimeout> | null = null
  let observer: MutationObserver | null = null

  function scheduleScan() {
    if (debounceTimer) clearTimeout(debounceTimer)
    debounceTimer = setTimeout(() => { onScan() }, DEBOUNCE_MS)
  }

  function startObserver() {
    if (observer) return
    observer = new MutationObserver(() => { if (enabled) scheduleScan() })
    observer.observe(document.body, { childList: true, subtree: true, attributes: true })
  }

  function stopObserver() {
    if (observer) { observer.disconnect(); observer = null }
  }

  function enable() { enabled = true; startObserver(); scheduleScan() }
  function disable() {
    enabled = false; stopObserver()
    if (debounceTimer) { clearTimeout(debounceTimer); debounceTimer = null }
  }
  function isEnabled() { return enabled }

  return { enable, disable, isEnabled }
}
