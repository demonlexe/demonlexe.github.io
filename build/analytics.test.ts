import { describe, expect, it } from 'vitest'
import { analyticsPlugin } from './analytics.ts'

type Tag = { tag: string; attrs?: Record<string, string | boolean>; children?: string; injectTo?: string }
type TransformIndexHtml = (html: string, ctx: { path: string; server?: unknown }) => Tag[]

function transform(ctx: { path: string; server?: unknown }) {
  const plugin = analyticsPlugin('GTM-TEST123')
  return (plugin.transformIndexHtml as unknown as TransformIndexHtml)('<p></p>', ctx)
}

describe('analyticsPlugin', () => {
  describe('in a build', () => {
    const tags = transform({ path: '/index.html' })

    it('defines dataLayer and gtag before anything else, then starts GTM', () => {
      const inline = tags.find((t) => t.tag === 'script' && !t.attrs?.src)
      expect(inline?.injectTo).toBe('head-prepend')
      expect(inline?.children).toContain('window.dataLayer = window.dataLayer || [];')
      expect(inline?.children).toContain('function gtag(){dataLayer.push(arguments);}')
      expect(inline?.children).toContain("gtag('js', new Date());")
      expect(inline?.children).toContain("event: 'gtm.js'")
    })

    it('loads the GTM container script asynchronously', () => {
      const external = tags.find((t) => t.tag === 'script' && t.attrs?.src)
      expect(external?.attrs).toEqual({
        async: true,
        src: 'https://www.googletagmanager.com/gtm.js?id=GTM-TEST123',
      })
      expect(external?.injectTo).toBe('head-prepend')
      expect(tags.indexOf(external!)).toBeGreaterThan(tags.findIndex((t) => !t.attrs?.src))
    })

    it('adds the GTM noscript iframe at the top of the body', () => {
      const noscript = tags.find((t) => t.tag === 'noscript')
      expect(noscript?.injectTo).toBe('body-prepend')
      expect(noscript?.children).toContain('https://www.googletagmanager.com/ns.html?id=GTM-TEST123')
    })

    it('injects the same tags into every page', () => {
      expect(transform({ path: '/recipes-to-grocery-list/index.html' })).toEqual(tags)
    })
  })

  describe('on the dev server', () => {
    const tags = transform({ path: '/index.html', server: {} })

    it('keeps gtag and dataLayer so events can be inspected locally', () => {
      expect(tags).toHaveLength(1)
      expect(tags[0].children).toContain('function gtag(){dataLayer.push(arguments);}')
    })

    it('does not load GTM, so local visits are not recorded', () => {
      expect(JSON.stringify(tags)).not.toContain('googletagmanager.com')
    })
  })
})
