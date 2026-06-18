import type { A11yViolation } from '../types'

export function createLogger() {
  function impactColor(impact: string): string {
    switch (impact) {
      case 'critical': return '#991b1b'
      case 'serious': return '#92400e'
      case 'moderate': return '#1e40af'
      case 'minor': return '#065f46'
      default: return '#6b7280'
    }
  }

  function logViolation(v: A11yViolation) {
    const impact = v.impact || 'unknown'
    const color = impactColor(impact)
    console.warn(
      `%c[nuxt3-ally] [${impact}] ${v.help}`,
      `color:${color};font-weight:bold`,
      `\n  ID: ${v.id}`,
      `\n  Elements: ${v.nodes.length}`,
      `\n  ${v.helpUrl}`,
    )
  }

  return { logViolation }
}
