import { defineNuxtPlugin, useHead } from '#imports'

const AXE_CDN_URL = 'https://cdn.jsdelivr.net/npm/axe-core@4.10.0/axe.min.js'

export default defineNuxtPlugin({
  name: 'nuxt3-ally-axe-inject',
  enforce: 'pre',
  setup() {
    // Use useHead to inject axe-core CDN script
    useHead({
      script: [
        {
          src: AXE_CDN_URL,
          tagPosition: 'head',
          tagAttributes: { 'data-ally': 'dev' },
        },
      ],
    })
  },
})