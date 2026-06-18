import type { A11yViolation, ViolationsByImpact } from '../types'

interface TabViolations { violations: A11yViolation[]; byImpact: ViolationsByImpact }

function groupByImpact(violations: A11yViolation[]): ViolationsByImpact {
  const grouped: ViolationsByImpact = {} as ViolationsByImpact
  for (const v of violations) {
    const impact = v.impact || 'unknown'
    if (!grouped[impact]) grouped[impact] = []
    grouped[impact].push(v)
  }
  return grouped
}

export function createViolationManager() {
  const tabStore: Map<string, TabViolations> = new Map()

  function processViolations(violations: A11yViolation[], route: string, tabId: string) {
    for (const v of violations) { v.route = route; v.timestamp = Date.now() }
    const existing = tabStore.get(tabId) ?? { violations: [], byImpact: {} as ViolationsByImpact }
    existing.violations = violations
    existing.byImpact = groupByImpact(violations)
    tabStore.set(tabId, existing)
  }

  function getAll(tabId: string) { return tabStore.get(tabId) ?? { violations: [], byImpact: {} as ViolationsByImpact } }
  function getByImpact(tabId: string) { return tabStore.get(tabId)?.byImpact ?? {} as ViolationsByImpact }
  function reset(tabId: string) { tabStore.delete(tabId) }
  function resetAll() { tabStore.clear() }

  return { processViolations, getAll, getByImpact, reset, resetAll }
}
