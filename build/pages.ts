import { resolve } from 'node:path'
import type { Plugin } from 'vite'
import { PAGE_PATHS } from '../src/config.ts'

/** Absolute paths of every page's index.html, keyed by page, for the Vite build input. */
export function htmlInputs(root: string) {
  return {
    landing: resolve(root, 'index.html'),
    portfolio: resolve(root, PAGE_PATHS.portfolio, 'index.html'),
    recipes: resolve(root, PAGE_PATHS.recipes, 'index.html'),
    quote: resolve(root, PAGE_PATHS.quote, 'index.html'),
  }
}

/**
 * Dev-server redirect from `/page` to `/page/`, matching GitHub Pages; without it
 * Vite's SPA fallback serves the landing page for nested paths missing the slash.
 */
export function trailingSlashPlugin(pagePaths: readonly string[]): Plugin {
  const bare = new Set(pagePaths.map((path) => `/${path.replace(/\/$/, '')}`))

  return {
    name: 'trailing-slash',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const [pathname, query] = (req.url ?? '').split(/\?(.*)/s)
        if (!bare.has(pathname)) return next()
        res.statusCode = 301
        res.setHeader('Location', `${pathname}/${query ? `?${query}` : ''}`)
        res.end()
      })
    },
  }
}
