import { describe, expect, it, vi } from 'vitest'
import { searchOpenverse } from './openverse.ts'

const apiImage = {
  id: '3d3fab98',
  title: 'Moon',
  foreign_landing_url: 'https://www.flickr.com/photos/27195496@N00/16516241478',
  url: 'https://live.staticflickr.com/8623/16516241478_1c74c9a1c6.jpg',
  creator: 'FlickrDelusions',
  creator_url: 'https://www.flickr.com/photos/27195496@N00',
  license: 'by-nc-sa',
  license_version: '2.0',
  license_url: 'https://creativecommons.org/licenses/by-nc-sa/2.0/',
  thumbnail: 'https://api.openverse.org/v1/images/3d3fab98/thumb/',
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status })
}

describe('searchOpenverse', () => {
  it('searches only public-domain Openverse images (CC0 and Public Domain Mark), without an API key', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({ results: [], page_count: 0 }),
    )
    await searchOpenverse('night sky', { page: 2, fetchFn })

    const [url, init] = fetchFn.mock.calls[0]
    const parsed = new URL(String(url))
    expect(parsed.origin + parsed.pathname).toBe('https://api.openverse.org/v1/images/')
    expect(parsed.searchParams.get('q')).toBe('night sky')
    expect(parsed.searchParams.get('page')).toBe('2')
    expect(parsed.searchParams.get('license')).toBe('cc0,pdm')
    expect(init?.headers).toBeUndefined()
  })

  it('maps results to the original image, a thumbnail fallback, and CC credit', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({ results: [apiImage], page_count: 3 }),
    )
    const result = await searchOpenverse('moon', { fetchFn })

    expect(result.hasMore).toBe(true)
    expect(result.photos).toEqual([
      {
        id: '3d3fab98',
        title: 'Moon',
        pageUrl: apiImage.foreign_landing_url,
        creator: 'FlickrDelusions',
        creatorUrl: apiImage.creator_url,
        license: 'CC BY-NC-SA 2.0',
        licenseUrl: apiImage.license_url,
        thumb: apiImage.thumbnail,
        full: apiImage.url,
      },
    ])
  })

  it('labels public-domain licenses without a CC prefix', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({
        results: [{ ...apiImage, license: 'cc0', license_version: '1.0', creator: null, creator_url: null }],
        page_count: 1,
      }),
    )
    const [photo] = (await searchOpenverse('moon', { fetchFn })).photos
    expect(photo.license).toBe('CC0 1.0')
    expect(photo.creator).toBe('Unknown')
    expect(photo.creatorUrl).toBeNull()
  })

  it('reports no more pages on the last page', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({ results: [apiImage], page_count: 2 }),
    )
    expect((await searchOpenverse('moon', { page: 2, fetchFn })).hasMore).toBe(false)
  })

  it('throws, flagging rate limits, when the request fails', async () => {
    const limited = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({}, 429))
    await expect(searchOpenverse('moon', { fetchFn: limited })).rejects.toMatchObject({
      name: 'OpenverseError',
      rateLimited: true,
    })

    const broken = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({}, 500))
    await expect(searchOpenverse('moon', { fetchFn: broken })).rejects.toMatchObject({
      rateLimited: false,
    })
  })

  describe('with the user’s Openverse API key', () => {
    function authWith(token: string | null) {
      return { getToken: vi.fn(async () => token), dropToken: vi.fn() }
    }

    it('sends the cached access token as a bearer token', async () => {
      const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ results: [], page_count: 0 }))
      await searchOpenverse('moon', { fetchFn, auth: authWith('tok-1') })

      const [, init] = fetchFn.mock.calls[0]
      expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer tok-1')
    })

    it('asks for 50 results per page with a key, and the anonymous maximum of 20 without one', async () => {
      const pageSize = async (token: string | null) => {
        const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ results: [], page_count: 0 }))
        await searchOpenverse('moon', { fetchFn, auth: authWith(token) })
        return new URL(String(fetchFn.mock.calls[0][0])).searchParams.get('page_size')
      }

      expect(await pageSize('tok-1')).toBe('50')
      expect(await pageSize(null)).toBe('20')
    })

    it('sends no Authorization header when no key is saved', async () => {
      const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ results: [], page_count: 0 }))
      await searchOpenverse('moon', { fetchFn, auth: authWith(null) })

      expect(fetchFn.mock.calls[0][1]?.headers).toBeUndefined()
    })

    it.each([401, 403])(
      'drops a token Openverse rejects (%i) and repeats the search anonymously',
      async (status) => {
        const fetchFn = vi
          .fn<typeof fetch>()
          .mockResolvedValueOnce(jsonResponse({ detail: 'Invalid token' }, status))
          .mockResolvedValueOnce(jsonResponse({ results: [apiImage], page_count: 1 }))
        const auth = authWith('tok-1')
        const result = await searchOpenverse('moon', { fetchFn, auth })

        expect(auth.dropToken).toHaveBeenCalled()
        expect(fetchFn).toHaveBeenCalledTimes(2)
        expect(fetchFn.mock.calls[1][1]?.headers).toBeUndefined()
        expect(new URL(String(fetchFn.mock.calls[1][0])).searchParams.get('page_size')).toBe('20')
        expect(result.photos).toHaveLength(1)
      },
    )
  })
})
