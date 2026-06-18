import { writeFile, mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { addPlugin, defineNuxtModule, createResolver, extendViteConfig, useLogger } from '@nuxt/kit'
import { setupDevToolsUI } from './devtools-utils'
import { formatMarkdownReport, getStats } from './runtime/utils/report-formatter'
import type { AllyModuleOptions } from './runtime/types'

const logger = useLogger('nuxt3-ally')

export default defineNuxtModule<AllyModuleOptions>({
  meta: { name: '@white-label/nuxt3-ally', version: '1.0.0', configKey: 'ally' },
  defaults: (nuxt) => ({
    enabled: nuxt.options.dev,
    defaultHighlight: false,
    logIssues: true,
    composables: true,
    verbose: false,
    axe: { options: {}, runOptions: {} },
    report: { enabled: !nuxt.options.dev, output: 'a11y-report.md', failOnViolation: true },
  }),
  setup(options, nuxt) {
    const resolver = createResolver(import.meta.url)

    // CRITICAL GUARD: only register runtime in dev mode
    if (!nuxt.options.dev) {
      if (options.verbose) logger.info('[nuxt3-ally] Skipping in production')
      return
    }

    logger.info('[nuxt3-ally] Setting up in dev mode')

    // Add client plugins: axe-inject (CDN) + full runtime pipeline
    addPlugin({ src: resolver.resolve('./runtime/plugins/axe-inject.client.ts'), mode: 'client' })
    addPlugin({ src: resolver.resolve('./runtime/plugin.ts'), mode: 'client' })

    // Setup DevTools UI (tab + proxy + RPC bridge)
    setupDevToolsUI(options, resolver.resolve, nuxt)

    extendViteConfig((config) => {
      config.optimizeDeps = config.optimizeDeps || {}
      config.optimizeDeps.include = config.optimizeDeps.include || []
      config.optimizeDeps.include.push('@white-label/nuxt3-ally > axe-core')
    })

    if (options.verbose) logger.info('[nuxt3-ally] DevTools UI registered')

    // Build-time report generation
    if (options.report?.enabled) {
      const allViolations: any[] = []
      let scannedRoutes = 0

      nuxt.hook('nitro:init', async (nitro) => {
        const { runAxeOnHtml } = await import('./runtime/utils/axe-server')
        nitro.hooks.hook('prerender:generate', async (route: any) => {
          if (!route.contents || !route.fileName?.endsWith('.html')) return
          scannedRoutes++
          try {
            const violations = await runAxeOnHtml(route.contents, route.route, {
              axeOptions: options.axe?.options,
              runOptions: options.axe?.runOptions,
            })
            allViolations.push(...violations)
          }
          catch (err) { logger.warn(`Failed to scan ${route.route}:`, err) }
        })
      })

      nuxt.hook('close', async () => {
        if (!scannedRoutes) return
        if (!allViolations.length) { logger.success(`No accessibility violations found across ${scannedRoutes} routes!`); return }
        const report = formatMarkdownReport(allViolations, scannedRoutes)
        const output = resolve(nuxt.options.buildDir, options.report.output)
        try {
          await mkdir(dirname(output), { recursive: true })
          await writeFile(output, report, 'utf-8')
        }
        catch (err) { logger.error('Failed to write report:', err); return }
        const stats = getStats(allViolations)
        logger.warn(`${stats.totalViolations} violations across ${scannedRoutes} routes (${stats.byImpact.critical || 0} critical, ${stats.byImpact.serious || 0} serious)`)
        logger.info(`Full report: ${output}`)
        if (options.report.failOnViolation) process.exitCode = 1
      })
    }
  },
})

declare module 'nuxt/schema' {
  interface PublicRuntimeConfig {
    ally?: { axe?: AllyModuleOptions['axe']; defaultHighlight?: boolean; logIssues?: boolean }
  }
}