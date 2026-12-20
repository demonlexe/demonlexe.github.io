/**
 * GA4 events sent through the `gtag()` that build/analytics.ts defines on every page.
 * Event names follow https://developers.google.com/analytics/devguides/collection/ga4/events
 */

type EventParams = Record<string, string | number | boolean>

declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
  }
}

export function trackEvent(name: string, params?: EventParams): void {
  window.gtag?.('event', name, params)
}

export function trackScreen(screenName: string): void {
  trackEvent('screen_view', { screen_name: screenName, page_path: window.location.pathname })
}

function linkSection(link: Element): string {
  const section = link.closest('section[id]')
  if (section) return section.id
  if (link.closest('nav, header')) return 'header'
  if (link.closest('footer')) return 'footer'
  return 'page'
}

/** `data-analytics-content-type="tool"` becomes `{ content_type: 'tool' }`. */
function declaredEvent(link: HTMLElement): [string, EventParams] | null {
  const { analyticsEvent, ...rest } = link.dataset
  if (!analyticsEvent) return null

  const params: EventParams = {}
  for (const [key, value] of Object.entries(rest)) {
    if (!key.startsWith('analytics') || value === undefined) continue
    const name = key
      .slice('analytics'.length)
      .replace(/^./, (c) => c.toLowerCase())
      .replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)
    params[name] = value
  }
  return [analyticsEvent, params]
}

/**
 * Sends `link_click` for every link clicked on the page, plus any semantic event the
 * link declares with `data-analytics-event` and `data-analytics-*` params.
 * Returns a function that stops tracking.
 */
export function installLinkTracking(root: Document): () => void {
  function onClick(event: MouseEvent) {
    const link = (event.target as Element | null)?.closest?.('a[href]')
    if (!(link instanceof HTMLAnchorElement)) return

    const url = new URL(link.href, window.location.href)
    trackEvent('link_click', {
      link_url: url.href,
      link_text: (link.getAttribute('aria-label') ?? link.textContent ?? '').trim(),
      link_domain: url.hostname,
      outbound: url.origin !== window.location.origin,
      link_section: linkSection(link),
    })

    const declared = declaredEvent(link)
    if (declared) trackEvent(...declared)
  }

  root.addEventListener('click', onClick, { capture: true })
  return () => root.removeEventListener('click', onClick, { capture: true })
}

/** Call once per page: records the screen view and starts link tracking. */
export function startAnalytics(screenName: string): () => void {
  trackScreen(screenName)
  return installLinkTracking(document)
}
