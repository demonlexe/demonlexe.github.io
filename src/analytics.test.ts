import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installLinkTracking, startAnalytics, trackEvent, trackScreen } from './analytics.ts'

describe('analytics', () => {
  const gtag = vi.fn()

  beforeEach(() => {
    gtag.mockReset()
    window.gtag = gtag
  })

  afterEach(() => {
    delete window.gtag
    document.body.innerHTML = ''
  })

  describe('trackEvent', () => {
    it('sends a GA4 event through gtag', () => {
      trackEvent('generate_ai_prompt', { item_count: 3 })
      expect(gtag).toHaveBeenCalledWith('event', 'generate_ai_prompt', { item_count: 3 })
    })

    it('does nothing when gtag has not loaded', () => {
      delete window.gtag
      expect(() => trackEvent('anything')).not.toThrow()
    })
  })

  describe('trackScreen', () => {
    it('sends a screen_view with the screen name and current path', () => {
      trackScreen('Landing')
      expect(gtag).toHaveBeenCalledWith('event', 'screen_view', {
        screen_name: 'Landing',
        page_path: window.location.pathname,
      })
    })
  })

  describe('installLinkTracking', () => {
    function click(html: string, selector = 'a') {
      document.body.innerHTML = html
      const uninstall = installLinkTracking(document)
      const target = document.querySelector(selector) as HTMLElement
      target.addEventListener('click', (e) => e.preventDefault())
      target.click()
      uninstall()
    }

    it('sends link_click for an outbound link with its section', () => {
      click(
        '<section id="contact"><a href="https://github.com/someone" target="_blank">GitHub</a></section>',
      )
      expect(gtag).toHaveBeenCalledWith('event', 'link_click', {
        link_url: 'https://github.com/someone',
        link_text: 'GitHub',
        link_domain: 'github.com',
        outbound: true,
        link_section: 'contact',
      })
    })

    it('marks same-site links as not outbound and falls back to header/footer/page', () => {
      click('<nav><a href="#tool">Scroll to tool</a></nav>')
      expect(gtag).toHaveBeenCalledWith(
        'event',
        'link_click',
        expect.objectContaining({ outbound: false, link_section: 'header', link_text: 'Scroll to tool' }),
      )

      click('<footer><a href="/">All projects</a></footer>')
      expect(gtag).toHaveBeenLastCalledWith(
        'event',
        'link_click',
        expect.objectContaining({ link_section: 'footer' }),
      )

      click('<a href="/">Home</a>')
      expect(gtag).toHaveBeenLastCalledWith(
        'event',
        'link_click',
        expect.objectContaining({ link_section: 'page' }),
      )
    })

    it('uses the aria-label for icon-only links', () => {
      click('<a href="https://www.linkedin.com/in/x" aria-label="LinkedIn"><svg></svg></a>')
      expect(gtag).toHaveBeenCalledWith(
        'event',
        'link_click',
        expect.objectContaining({ link_text: 'LinkedIn' }),
      )
    })

    it('tracks clicks on elements nested inside a link', () => {
      click('<a href="https://x.test/"><span id="inner">Inner</span></a>', '#inner')
      expect(gtag).toHaveBeenCalledWith(
        'event',
        'link_click',
        expect.objectContaining({ link_url: 'https://x.test/' }),
      )
    })

    it('also sends the semantic event declared with data-analytics-* attributes', () => {
      click(
        '<a href="https://discord.com/users/1" data-analytics-event="generate_lead" data-analytics-method="discord">Discord</a>',
      )
      expect(gtag).toHaveBeenCalledWith('event', 'link_click', expect.any(Object))
      expect(gtag).toHaveBeenCalledWith('event', 'generate_lead', { method: 'discord' })
    })

    it('converts multi-word data attributes to snake_case params', () => {
      click(
        '<a href="/x/" data-analytics-event="select_content" data-analytics-content-type="tool" data-analytics-content-id="x">X</a>',
      )
      expect(gtag).toHaveBeenCalledWith('event', 'select_content', {
        content_type: 'tool',
        content_id: 'x',
      })
    })

    it('ignores clicks that are not on links', () => {
      click('<button>Nope</button>', 'button')
      expect(gtag).not.toHaveBeenCalled()
    })

    it('stops tracking after uninstall', () => {
      document.body.innerHTML = '<a href="/">Home</a>'
      installLinkTracking(document)()
      ;(document.querySelector('a') as HTMLElement).addEventListener('click', (e) => e.preventDefault())
      ;(document.querySelector('a') as HTMLElement).click()
      expect(gtag).not.toHaveBeenCalled()
    })
  })

  describe('startAnalytics', () => {
    it('sends the screen view and starts link tracking', () => {
      document.body.innerHTML = '<a href="/">Home</a>'
      const stop = startAnalytics('Roblox Portfolio')
      ;(document.querySelector('a') as HTMLElement).addEventListener('click', (e) => e.preventDefault())
      ;(document.querySelector('a') as HTMLElement).click()
      stop()

      expect(gtag).toHaveBeenCalledWith('event', 'screen_view', expect.objectContaining({ screen_name: 'Roblox Portfolio' }))
      expect(gtag).toHaveBeenCalledWith('event', 'link_click', expect.any(Object))
    })
  })
})
