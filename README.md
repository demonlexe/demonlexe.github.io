# DemonLexe — Roblox Portfolio

Personal portfolio site for **DemonLexe**, built with React, TypeScript, Vite,
React Bootstrap, and Bootstrap 5.

## Stack

| Package        | Version  |
| -------------- | -------- |
| react          | 19.x     |
| react-dom      | 19.x     |
| typescript     | 5.x      |
| vite           | 8.x      |
| react-bootstrap| 2.x      |
| bootstrap      | 5.3.x    |

## Getting started

```bash
npm install
npm run dev      # start the dev server
npm run build    # type-check and build to dist/
npm run preview  # preview the production build
npm run lint     # run oxlint
npm test         # run vitest unit/component tests
```

## Pages

The site is a Vite multi-page build. Each page has its own `index.html`, so
GitHub Pages serves nested paths (and their `#section` links) directly:

| URL                         | HTML                                 | Entry                   |
| --------------------------- | ------------------------------------ | ----------------------- |
| `/`                         | `index.html`                         | `src/landing/main.tsx`  |
| `/rbx-portfolio/`           | `rbx-portfolio/index.html`           | `src/main.tsx`          |
| `/recipes-to-grocery-list/` | `recipes-to-grocery-list/index.html` | `src/recipes/main.tsx`  |

Page paths live in `PAGE_PATHS` (`src/config.ts`); `build/pages.ts` turns them
into the build inputs. To add a page, add its path there, create
`<path>index.html`, and add a link block to `siteConfig.landing.links`.

## Project structure

```
src/
  components/
    SiteHeader.tsx  # shared sticky header (brand, optional badge, links)
    Header.tsx      # portfolio header: SiteHeader + availability lozenge + tabs
    Footer.tsx      # shared footer (title, All projects link, license notice)
  landing/          # site root: vertical card of links to each project
  recipes/          # Recipes to Grocery List calculator
  config.ts         # site configuration (page paths, portfolio, landing, SEO)
  App.tsx           # Roblox portfolio page
  index.css         # global styles (imported after Bootstrap)
  main.tsx          # portfolio entry point; imports Bootstrap CSS first

build/
  pages.ts           # build inputs per page + dev trailing-slash redirect
  robloxHeadshot.ts  # Vite plugin: fetches the avatar headshot for config.robloxUserId
```

## Roblox headshot

The home page shows the Roblox avatar headshot for `siteConfig.robloxUserId`
(`src/config.ts`). Roblox's thumbnails API sends no CORS headers, so the image is
fetched by a Vite plugin at dev-server/build time and served as `/headshot.png`
rather than from the browser. Building therefore requires network access.

## SEO

Portfolio search metadata lives in `siteConfig.seo` (`src/config.ts`): `siteUrl`,
`path`, `title` (≤60 chars), `description` (≤160 chars), and `keywords`; the
landing and recipes pages use `siteConfig.landing.seo` and `siteConfig.recipes.seo`.
The Vite plugin in `build/seo.ts` injects each page's `<title>`, description meta,
canonical link, and Open Graph and Twitter tags (plus keywords and schema.org
`Person` JSON-LD on the portfolio), and emits `robots.txt` and a `sitemap.xml`
listing every page into `dist/` on build.
Update `siteUrl` if the site moves to a custom domain.

## Analytics

`build/analytics.ts` injects the Google Tag Manager container
(`siteConfig.analytics.gtmContainerId`) into every page. `window.gtag` and
`dataLayer` are defined on the dev server too, but GTM itself only loads in
production builds, so local visits aren't recorded; inspect `window.dataLayer`
in the browser console to see events while developing.

`src/analytics.ts` sends [GA4 events](https://developers.google.com/analytics/devguides/collection/ga4/events):

| Event                | When                                                            |
| -------------------- | --------------------------------------------------------------- |
| `screen_view`        | Each page loads (`screen_name`: Landing, Roblox Portfolio, ...) |
| `view_section`       | A portfolio section scrolls into view                           |
| `link_click`         | Any link is clicked (url, text, domain, outbound, section)      |
| `generate_lead`      | A Discord / Roblox / GitHub contact link is clicked             |
| `select_content`     | A tool card, game, or LinkedIn link is clicked                  |
| `generate_ai_prompt` | "Give prompt to AI" is clicked (item count, copied or failed)   |

To send a semantic event from a link, add `data-analytics-event="<name>"` plus
`data-analytics-<param>` attributes; `data-analytics-content-type="tool"` is sent
as `content_type: 'tool'`. For anything else, call `trackEvent(name, params)`.

## Bootstrap

Bootstrap's stylesheet is imported first in `src/main.tsx` so that project
styles take precedence over framework defaults:

```ts
import 'bootstrap/dist/css/bootstrap.min.css'
import './index.css'
```

React Bootstrap components are imported individually, e.g.
`import Container from 'react-bootstrap/Container'`. Only the CSS is bundled —
no Bootstrap JavaScript bundle is included, so interactive components must come
from React Bootstrap rather than raw Bootstrap JS.

## License

This project is **not** open source and is **not** licensed under any open
source license. All rights reserved by DemonLexe — see [LICENSE](./LICENSE) for
the full terms.
