# @white-label/nuxt3-ally

[![npm version](https://img.shields.io/npm/v/@white-label/nuxt3-ally)](https://www.npmjs.com/package/@white-label/nuxt3-ally)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

Nuxt 3 accessibility helper module with DevTools integration and **axe-core** runtime scanning. Catch WCAG violations during development — before they reach production.

## Features

- 🛠 **DevTools Tab** — full-featured panel inside Nuxt DevTools with violation cards, impact badges, and stats
- 🔍 **Auto-Scan** — automatic `axe.run()` on `page:finish` and route changes, with MutationObserver for live DOM updates
- 🎯 **WCAG Filter** — filter violations by WCAG level (A, AA, AAA) and best practices
- 💡 **Element Highlighting** — click any violation to highlight affected elements with colored badges
- 🧩 **Composable API** — `useA11y()` and `useA11yReport()` for programmatic access to scan results
- 🔒 **Zero Production Leakage** — dev-only guard ensures axe-core is never bundled into production
- 📊 **Build-time Report** — generates `a11y-report.md` on production builds (configurable)
- 🏷 **Multi-Tab Support** — each browser tab tracks its own violations independently

## Quick Start

```bash
npm install --save-dev @white-label/nuxt3-ally
# or
pnpm add -D @white-label/nuxt3-ally
```

Add to `nuxt.config.ts`:

```ts
export default defineNuxtConfig({
  modules: ['@white-label/nuxt3-ally'],
})
```

Start your dev server and open Nuxt DevTools — you'll see the **"Nuxt a11y"** tab.

## Configuration

```ts
export default defineNuxtConfig({
  modules: ['@white-label/nuxt3-ally'],
  ally: {
    // Enable/disable the module (default: dev mode only)
    enabled: true,

    // Auto-highlight violations on scan
    defaultHighlight: false,

    // Log violations to console
    logIssues: true,

    // Register composables (useA11y, useA11yReport)
    composables: true,

    // Verbose logging
    verbose: false,

    // axe-core configuration
    axe: {
      options: {},      // axe.configure() options
      runOptions: {},   // axe.run() options (overrides)
    },

    // Build-time report
    report: {
      enabled: true,           // Generate report on production build
      output: 'a11y-report.md', // Output file path
      failOnViolation: true,   // Fail build on violations
    },
  },
})
```

## Composables

```vue
<script setup>
import { useA11y } from '#imports'

const { violations, isScanning, lastResults, runScan } = useA11y()

// violations: Ref<A11yViolation[]>
// isScanning: Ref<boolean>
// lastResults: Ref<ScanResult | null>
// runScan(): manually trigger a scan
</script>
```

```vue
<script setup>
import { useA11yReport } from '#imports'

const { critical, serious, moderate, minor, all } = useA11yReport()

// Filtered by impact level
</script>
```

## Architecture

```
plugin.ts (page runtime)
  ├── import.meta.hot.send() → Vite WS → devtools-utils.ts → Birpc RPC → DevTools iframe
  └── window.postMessage() → useA11y / useA11yReport composables
```

The module uses a **dual-channel communication architecture**:

1. **HMR Bridge + Birpc RPC** — DevTools iframe ↔ Nuxt server ↔ page plugin (bidirectional commands and results)
2. **postMessage** — page plugin → composables (lightweight, no server involvement)

## How It Works

1. On `page:finish`, the plugin loads axe-core from CDN and runs `axe.run()`
2. Violations are stored per-route and broadcast to DevTools via HMR
3. The DevTools iframe renders violation cards with impact badges and node details
4. Composables receive results via `window.postMessage` for programmatic access
5. A MutationObserver with 500ms debounce watches for DOM changes (optional auto-scan)

## License

MIT
