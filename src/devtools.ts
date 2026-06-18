// Re-export setupDevToolsUI — this file no longer defines a Nuxt module.
// The module is defined in module.ts; this file only exists to hold the
// setupDevToolsUI function (extracted to avoid ESM evaluation order issue:
// defineNuxtModule() runs before named exports are resolved).
export { setupDevToolsUI } from './devtools-utils'