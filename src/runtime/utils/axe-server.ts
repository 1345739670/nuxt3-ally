import { parseHTML } from 'linkedom'
import type { Spec as AxeOptions, RunOptions as AxeRunOptions } from 'axe-core'
import type { A11yViolation } from '../types'

export async function runAxeOnHtml(
  html: string,
  route: string,
  config?: { axeOptions?: AxeOptions; runOptions?: AxeRunOptions },
): Promise<A11yViolation[]> {
  const window = parseHTML(html).window as any
  const axe = window.axe
  if (!axe) return []
  try {
    const results = await axe.run(window.document, config || {})
    return (results.violations || []).map((v: any) => ({
      id: v.id, impact: v.impact, help: v.help, helpUrl: v.helpUrl,
      description: v.description,
      nodes: v.nodes.map((n: any) => ({ target: n.target, html: n.html, failureSummary: n.failureSummary })),
      tags: v.tags || [], timestamp: Date.now(), route,
    }))
  }
  catch { return [] }
}
