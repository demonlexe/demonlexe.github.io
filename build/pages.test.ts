import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { PAGE_PATHS } from '../src/config.ts'
import { htmlInputs, trailingSlashPlugin } from './pages.ts'

const root = resolve(import.meta.dirname, '..')

describe('htmlInputs', () => {
  const inputs = htmlInputs(root)

  it('builds the landing page plus one page per nested path', () => {
    expect(inputs).toEqual({
      landing: resolve(root, 'index.html'),
      portfolio: resolve(root, PAGE_PATHS.portfolio, 'index.html'),
      recipes: resolve(root, PAGE_PATHS.recipes, 'index.html'),
      quote: resolve(root, PAGE_PATHS.quote, 'index.html'),
    })
  })

  it.each([
    ['landing', '/src/landing/main.tsx'],
    ['portfolio', '/src/main.tsx'],
    ['recipes', '/src/recipes/main.tsx'],
    ['quote', '/src/quote/main.tsx'],
  ] as const)('has a %s index.html that loads %s', (page, entry) => {
    const file = inputs[page]
    expect(existsSync(file), file).toBe(true)
    expect(readFileSync(file, 'utf8')).toContain(`<script type="module" src="${entry}"></script>`)
  })
})

describe('trailingSlashPlugin', () => {
  type Middleware = (
    req: { url?: string },
    res: { statusCode: number; setHeader: (k: string, v: string) => void; end: () => void },
    next: () => void,
  ) => void

  function middleware(): Middleware {
    const use = vi.fn()
    const plugin = trailingSlashPlugin(['rbx-portfolio/'])
    ;(plugin.configureServer as (server: unknown) => void)({ middlewares: { use } })
    return use.mock.calls[0][0]
  }

  function request(url: string) {
    const res = { statusCode: 200, setHeader: vi.fn(), end: vi.fn() }
    const next = vi.fn()
    middleware()({ url }, res, next)
    return { res, next }
  }

  it('redirects a page path without its trailing slash, like GitHub Pages does', () => {
    const { res, next } = request('/rbx-portfolio?x=1')
    expect(res.statusCode).toBe(301)
    expect(res.setHeader).toHaveBeenCalledWith('Location', '/rbx-portfolio/?x=1')
    expect(res.end).toHaveBeenCalled()
    expect(next).not.toHaveBeenCalled()
  })

  it.each(['/rbx-portfolio/', '/', '/rbx-portfolio-other', '/src/main.tsx'])(
    'passes %s through',
    (url) => {
      const { res, next } = request(url)
      expect(next).toHaveBeenCalled()
      expect(res.end).not.toHaveBeenCalled()
    },
  )
})
