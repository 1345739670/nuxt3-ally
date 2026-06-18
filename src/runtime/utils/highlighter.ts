import { HMR_EVENTS } from '../types'

interface HighlightBadge { id: number; selector: string; color: string }
let badges: Map<string, HighlightBadge> = new Map()
let nextId = 1

const BADGE_CSS = '.__nuxt-a11y-badge{position:fixed;z-index:99999;pointer-events:none;font-family:monospace;font-size:11px;font-weight:700;padding:2px 5px;border-radius:3px;border:1px solid rgba(0,0,0,0.3);box-shadow:0 1px 3px rgba(0,0,0,0.2);transform:translate(-50%,-50%);transition:opacity 0.2s;}'

function injectStyle() {
  if (document.getElementById('__nuxt-a11y-styles')) return
  const style = document.createElement('style')
  style.id = '__nuxt-a11y-styles'
  style.textContent = BADGE_CSS
  document.head.appendChild(style)
}

function getSelector(element: Element): string {
  if (element.id) return `#${element.id}`
  const parts: string[] = []
  let el: Element | null = element
  while (el && el !== document.body && parts.length < 5) {
    const tag = el.tagName.toLowerCase()
    const classes = Array.from(el.classList).filter(c => !c.startsWith('__')).slice(0, 2)
    const classPart = classes.length ? '.' + classes.join('.') : ''
    const siblings = el.parentElement ? Array.from(el.parentElement.children).filter(s => s.tagName === el!.tagName) : []
    const nth = siblings.indexOf(el) + 1
    parts.unshift(`${tag}${classPart}:nth-of-type(${nth})`)
    el = el.parentElement
  }
  return parts.join(' > ')
}

export function createHighlighter() {
  injectStyle()

  function highlightElement(selector: string, id?: number, color?: string) {
    try {
      const element = document.querySelector(selector) as Element | null
      if (!element) return
      const badgeId = id ?? nextId++
      const badge = document.createElement('div')
      badge.className = '__nuxt-a11y-badge'
      badge.setAttribute('aria-hidden', 'true')
      badge.textContent = String(badgeId)
      badge.style.background = color || '#e53e3e'
      badge.style.color = '#fff'
      const rect = element.getBoundingClientRect()
      badge.style.left = (rect.left + rect.width / 2) + 'px'
      badge.style.top = (rect.top + rect.height / 2) + 'px'
      document.body.appendChild(badge)
      badges.set(selector, { id: badgeId, selector, color: color || '#e53e3e' })
      const observer = new MutationObserver(() => {
        const r = element.getBoundingClientRect()
        badge.style.left = (r.left + r.width / 2) + 'px'
        badge.style.top = (r.top + r.height / 2) + 'px'
      })
      observer.observe(document.body, { childList: true, subtree: true, attributes: true })
    }
    catch (e) { console.warn('[nuxt3-ally] highlightElement failed:', e) }
  }

  function unhighlightElement(selector: string) {
    const bid = badges.get(selector)?.id
    if (bid === undefined) return
    document.querySelectorAll('.__nuxt-a11y-badge').forEach(b => { if (b.textContent === String(bid)) b.remove() })
    badges.delete(selector)
  }

  function unhighlightAll() {
    document.querySelectorAll('.__nuxt-a11y-badge').forEach(b => b.remove())
    badges.clear()
  }

  function updateElementId(selector: string, id: number) {
    const badge = [...document.querySelectorAll('.__nuxt-a11y-badge')].find(b => {
      const el = document.querySelector(selector)
      return el && Math.abs(parseFloat(b.style.left) - (el.getBoundingClientRect().left + el.offsetWidth/2)) < 5
    })
    if (badge) badge.textContent = String(id)
  }

  function removeElementIdBadge(selector: string) {
    const bid = badges.get(selector)?.id
    if (bid === undefined) return
    document.querySelectorAll('.__nuxt-a11y-badge').forEach(b => { if (b.textContent === String(bid)) b.remove() })
    badges.delete(selector)
  }

  function scrollToElement(selector: string) {
    const el = document.querySelector(selector) as Element | null
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  return { highlightElement, unhighlightElement, unhighlightAll, updateElementId, removeElementIdBadge, scrollToElement }
}
