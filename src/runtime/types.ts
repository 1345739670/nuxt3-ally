import type { Spec as AxeOptions, RunOptions as AxeRunOptions } from 'axe-core'

export interface A11yViolationNode {
  target: axe.NodeResult['target']
  html: string
  failureSummary: string | undefined
}

export interface A11yViolation {
  id: string
  impact: axe.ImpactValue | undefined
  help: string
  helpUrl: string
  description: string
  nodes: A11yViolationNode[]
  tags: axe.TagValue[]
  timestamp: number
  route?: string
}

export type ViolationsByImpact = Record<NonNullable<axe.ImpactValue>, A11yViolation[]>

export interface ReportStats {
  totalViolations: number
  byImpact: Record<string, number>
}

export interface A11yWindow extends Window {
  __nuxt_a11y_run__?: () => Promise<void>
  __nuxt_a11y_enableConstantScanning__?: () => void
  __nuxt_a11y_disableConstantScanning__?: () => void
  __nuxt_a11y_highlightElement__?: (selector: string, id?: number, color?: string) => void
  __nuxt_a11y_unhighlightElement__?: (selector: string) => void
  __nuxt_a11y_unhighlightAll__?: () => void
}

export interface AllyModuleOptions {
  enabled?: boolean
  defaultHighlight?: boolean
  logIssues?: boolean
  injectAxeRuntime?: boolean
  composables?: boolean
  verbose?: boolean
  axe?: {
    options?: AxeOptions
    runOptions?: AxeRunOptions
  }
  report?: {
    enabled?: boolean
    output?: string
    failOnViolation?: boolean
  }
}

export const HMR_EVENTS = {
  SHOW_VIOLATIONS: 'nuxt-a11y:showViolations',
  SCAN_RUNNING: 'nuxt-a11y:scanRunning',
  CONSTANT_SCANNING_ENABLED: 'nuxt-a11y:constantScanningEnabled',
  ROUTE_CHANGED: 'nuxt-a11y:routeChanged',
  ACTIVE_TAB_CHANGED: 'nuxt-a11y:activeTabChanged',
  CONNECTED: 'nuxt-a11y:connected',
  ENABLE_SCANNING: 'nuxt-a11y:enableConstantScanning',
  DISABLE_SCANNING: 'nuxt-a11y:disableConstantScanning',
  TRIGGER_SCAN: 'nuxt-a11y:triggerScan',
  HIGHLIGHT_ELEMENT: 'nuxt-a11y:highlightElement',
  UNHIGHLIGHT_ELEMENT: 'nuxt-a11y:unhighlightElement',
  UNHIGHLIGHT_ALL: 'nuxt-a11y:unhighlightAll',
  UPDATE_ELEMENT_ID: 'nuxt-a11y:updateElementId',
  REMOVE_ELEMENT_ID_BADGE: 'nuxt-a11y:removeElementIdBadge',
  SCROLL_TO_ELEMENT: 'nuxt-a11y:scrollToElement',
  RESET: 'nuxt-a11y:reset',
} as const

export const IMPACT_COLORS = {
  critical: { light: { bg: '#fee2e2', text: '#991b1b' }, dark: { bg: '#7f1d1d', text: '#fecaca' } },
  serious:  { light: { bg: '#fef3c7', text: '#92400e' }, dark: { bg: '#78350f', text: '#fde68a' } },
  moderate: { light: { bg: '#dbeafe', text: '#1e40af' }, dark: { bg: '#1e3a8a', text: '#bfdbfe' } },
  minor:    { light: { bg: '#d1fae5', text: '#065f46' }, dark: { bg: '#064e3b', text: '#a7f3d0' } },
}
