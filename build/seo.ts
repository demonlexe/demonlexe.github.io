import type { HtmlTagDescriptor, Plugin } from 'vite'
import type { SiteConfig } from '../src/config.ts'
import { yearsSince } from '../src/experience.ts'

const IMAGE_PATH = 'headshot.png'
const ROBOTS_FILENAME = 'robots.txt'
const SITEMAP_FILENAME = 'sitemap.xml'

function siteUrl(config: SiteConfig): string {
  return config.seo.siteUrl.replace(/\/*$/, '/')
}

function imageUrl(config: SiteConfig): string {
  return `${siteUrl(config)}${IMAGE_PATH}`
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

/** schema.org Person data, serialised safely for embedding in a <script> element. */
export function buildJsonLd(config: SiteConfig): string {
  const { seo, profile, robloxUserId } = config
  const knowsAbout = [...new Set([...profile.skills.map((skill) => skill.name), ...seo.keywords])]

  const data = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.username,
    url: siteUrl(config),
    image: imageUrl(config),
    description: seo.description,
    jobTitle: 'Roblox Developer',
    knowsAbout,
    sameAs: [`https://www.roblox.com/users/${robloxUserId}/profile`],
  }

  return JSON.stringify(data).replaceAll('<', '\\u003c')
}

interface PageMeta {
  title: string
  description: string
  keywords?: readonly string[]
  /** Absolute canonical url. */
  url: string
  /** Absolute preview image url; defaults to the Roblox headshot. */
  image?: string
  /** Defaults to the Roblox username. */
  siteName?: string
  /** Defaults to `summary`; use `summary_large_image` for a big preview. */
  twitterCard?: 'summary' | 'summary_large_image'
}

function buildPageTags(config: SiteConfig, page: PageMeta): HtmlTagDescriptor[] {
  const { seo, profile } = config
  const image = page.image ?? imageUrl(config)

  const meta = (
    key: 'name' | 'property',
    name: string,
    content: string,
  ): HtmlTagDescriptor => ({
    tag: 'meta',
    attrs: { [key]: name, content },
    injectTo: 'head',
  })

  return [
    { tag: 'title', children: page.title, injectTo: 'head-prepend' },
    meta('name', 'description', page.description),
    ...(page.keywords ? [meta('name', 'keywords', page.keywords.join(', '))] : []),
    meta('name', 'author', profile.username),
    meta('name', 'robots', 'index, follow'),
    { tag: 'link', attrs: { rel: 'canonical', href: page.url }, injectTo: 'head' },

    meta('property', 'og:type', 'website'),
    meta('property', 'og:title', page.title),
    meta('property', 'og:description', page.description),
    meta('property', 'og:url', page.url),
    meta('property', 'og:locale', seo.locale),
    meta('property', 'og:site_name', page.siteName ?? profile.username),
    meta('property', 'og:image', image),

    meta('name', 'twitter:card', page.twitterCard ?? 'summary'),
    meta('name', 'twitter:title', page.title),
    meta('name', 'twitter:description', page.description),
    meta('name', 'twitter:image', image),
  ]
}

/** Head tags for the Roblox portfolio page. */
export function buildSeoTags(config: SiteConfig): HtmlTagDescriptor[] {
  const { seo } = config
  return [
    ...buildPageTags(config, {
      title: seo.title,
      description: seo.description,
      keywords: seo.keywords,
      url: `${siteUrl(config)}${seo.path}`,
    }),
    {
      tag: 'script',
      attrs: { type: 'application/ld+json' },
      children: buildJsonLd(config),
      injectTo: 'head',
    },
  ]
}

/** Head tags for the landing page at the site root. */
export function buildLandingSeoTags(config: SiteConfig): HtmlTagDescriptor[] {
  const { landing } = config
  return buildPageTags(config, {
    ...landing.seo,
    url: siteUrl(config),
    image: `${siteUrl(config)}${landing.headshot}`,
    siteName: landing.name,
  })
}

/** Head tags for the Recipes to Grocery List page. */
export function buildRecipesSeoTags(config: SiteConfig): HtmlTagDescriptor[] {
  const { recipes } = config
  return buildPageTags(config, { ...recipes.seo, url: `${siteUrl(config)}${recipes.path}` })
}

/** Head tags for the Instagram Quote Generator page, including WebApplication JSON-LD. */
export function buildQuoteSeoTags(config: SiteConfig): HtmlTagDescriptor[] {
  const { title, description, keywords, image } = config.quote.seo
  const url = `${siteUrl(config)}${config.quote.path}`
  const imageUrl = `${siteUrl(config)}${image}`

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: title,
    description,
    url,
    image: imageUrl,
    keywords: keywords.join(', '),
    applicationCategory: 'DesignApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  }

  return [
    ...buildPageTags(config, {
      title,
      description,
      keywords,
      url,
      image: imageUrl,
      twitterCard: 'summary_large_image',
    }),
    {
      tag: 'script',
      attrs: { type: 'application/ld+json' },
      children: JSON.stringify(jsonLd).replaceAll('<', '\\u003c'),
      injectTo: 'head',
    },
  ]
}

export function buildRobotsTxt(config: SiteConfig): string {
  return `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl(config)}${SITEMAP_FILENAME}\n`
}

export function buildSitemapXml(config: SiteConfig): string {
  const root = siteUrl(config)
  const urls = [root, ...config.landing.links.map((link) => `${root}${link.path}`)]

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((url) => `  <url><loc>${escapeXml(url)}</loc></url>`),
    '</urlset>',
    '',
  ].join('\n')
}

/**
 * Injects title/meta/Open Graph/JSON-LD tags from `siteConfig` into each page's
 * index.html (and fills `{{years}}` in the markup), and emits robots.txt and
 * sitemap.xml on build.
 */
export function seoPlugin(config: SiteConfig): Plugin {
  return {
    name: 'seo',
    transformIndexHtml(html, ctx) {
      const tagsByPath: Record<string, () => HtmlTagDescriptor[]> = {
        '/index.html': () => buildLandingSeoTags(config),
        [`/${config.seo.path}index.html`]: () => buildSeoTags(config),
        [`/${config.recipes.path}index.html`]: () => buildRecipesSeoTags(config),
        [`/${config.quote.path}index.html`]: () => buildQuoteSeoTags(config),
      }
      return {
        html: html.replaceAll('{{years}}', String(yearsSince(config.profile.careerStartYear))),
        tags: tagsByPath[ctx.path]?.() ?? [],
      }
    },
    buildStart() {
      if (this.environment.mode !== 'build') return
      this.emitFile({
        type: 'asset',
        fileName: ROBOTS_FILENAME,
        source: buildRobotsTxt(config),
      })
      this.emitFile({
        type: 'asset',
        fileName: SITEMAP_FILENAME,
        source: buildSitemapXml(config),
      })
    },
  }
}
