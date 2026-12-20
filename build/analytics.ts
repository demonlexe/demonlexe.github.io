import type { HtmlTagDescriptor, Plugin } from 'vite'

const GTAG_STUB = [
  'window.dataLayer = window.dataLayer || [];',
  'function gtag(){dataLayer.push(arguments);}',
  "gtag('js', new Date());",
].join('\n')

/**
 * Adds Google Tag Manager to every page. `gtag()` and `dataLayer` are always defined
 * so src/analytics.ts can send events; GTM itself only loads in production builds,
 * keeping local dev visits out of the reports.
 */
export function analyticsPlugin(containerId: string): Plugin {
  const id = encodeURIComponent(containerId)

  return {
    name: 'analytics',
    transformIndexHtml(_html, ctx) {
      if (ctx.server) {
        return [{ tag: 'script', children: GTAG_STUB, injectTo: 'head-prepend' }]
      }

      const tags: HtmlTagDescriptor[] = [
        {
          tag: 'script',
          children: `${GTAG_STUB}\ndataLayer.push({'gtm.start': new Date().getTime(), event: 'gtm.js'});`,
          injectTo: 'head-prepend',
        },
        {
          tag: 'script',
          attrs: { async: true, src: `https://www.googletagmanager.com/gtm.js?id=${id}` },
          injectTo: 'head-prepend',
        },
        {
          tag: 'noscript',
          children: `<iframe src="https://www.googletagmanager.com/ns.html?id=${id}" height="0" width="0" style="display:none;visibility:hidden"></iframe>`,
          injectTo: 'body-prepend',
        },
      ]
      return tags
    },
  }
}
