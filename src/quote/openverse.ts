import { dropAccessToken, getAccessToken } from './openverseAuth.ts'

const SEARCH_URL = 'https://api.openverse.org/v1/images/'
/** Openverse rejects larger pages from anonymous requests. */
const PAGE_SIZE = 20
const AUTHENTICATED_PAGE_SIZE = 50
/** CC0 and Public Domain Mark: free to use without crediting the creator. */
const LICENSES = 'cc0,pdm'

/** A public-domain image found through Openverse (https://openverse.org). */
export interface StockPhoto {
  id: string
  title: string
  /** The image's page on its source site, e.g. Flickr or Wikimedia Commons. */
  pageUrl: string
  creator: string
  creatorUrl: string | null
  /** Short label such as "CC0 1.0". */
  license: string
  licenseUrl: string
  /** Openverse's proxied thumbnail, always served with CORS. */
  thumb: string
  /** The original image on its source site. */
  full: string
}

interface ApiImage {
  id: string
  title: string | null
  foreign_landing_url: string
  url: string
  creator: string | null
  creator_url: string | null
  license: string
  license_version: string
  license_url: string
  thumbnail: string
}

export class OpenverseError extends Error {
  readonly rateLimited: boolean

  constructor(message: string, rateLimited: boolean) {
    super(message)
    this.name = 'OpenverseError'
    this.rateLimited = rateLimited
  }
}

function licenseLabel(license: string, version: string): string {
  const name = license === 'cc0' || license === 'pdm' ? license.toUpperCase() : `CC ${license.toUpperCase()}`
  return `${name} ${version}`.trim()
}

/** Supplies the user's Openverse access token, if they added an API key. */
export interface OpenverseAuth {
  getToken(): Promise<string | null>
  dropToken(): void
}

const savedKeyAuth: OpenverseAuth = { getToken: () => getAccessToken(), dropToken: dropAccessToken }

export async function searchOpenverse(
  query: string,
  { page = 1, fetchFn = fetch, auth = savedKeyAuth }: { page?: number; fetchFn?: typeof fetch; auth?: OpenverseAuth } = {},
): Promise<{ photos: StockPhoto[]; hasMore: boolean }> {
  function searchUrl(pageSize: number): URL {
    const url = new URL(SEARCH_URL)
    url.search = new URLSearchParams({
      q: query,
      page: String(page),
      page_size: String(pageSize),
      license: LICENSES,
    }).toString()
    return url
  }

  const token = await auth.getToken()
  let response = token
    ? await fetchFn(searchUrl(AUTHENTICATED_PAGE_SIZE), { headers: { Authorization: `Bearer ${token}` } })
    : await fetchFn(searchUrl(PAGE_SIZE))
  if (token && (response.status === 401 || response.status === 403)) {
    auth.dropToken()
    response = await fetchFn(searchUrl(PAGE_SIZE))
  }
  if (!response.ok) {
    throw new OpenverseError(`Openverse search failed (${response.status})`, response.status === 429)
  }

  const body = (await response.json()) as { results: ApiImage[]; page_count: number }
  return {
    hasMore: page < body.page_count,
    photos: body.results.map((image) => ({
      id: image.id,
      title: image.title || 'Untitled',
      pageUrl: image.foreign_landing_url,
      creator: image.creator || 'Unknown',
      creatorUrl: image.creator_url,
      license: licenseLabel(image.license, image.license_version),
      licenseUrl: image.license_url,
      thumb: image.thumbnail,
      full: image.url,
    })),
  }
}
