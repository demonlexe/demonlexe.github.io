import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  dropAccessToken,
  getAccessToken,
  OpenverseKeyError,
  removeOpenverseKey,
  savedOpenverseKey,
  saveOpenverseKey,
} from './openverseAuth.ts'

const TOKEN_URL = 'https://api.openverse.org/v1/auth_tokens/token/'
const STORAGE_KEY = 'quote.openverseKey'
const key = { clientId: 'my-id', clientSecret: 'my-secret' }

function tokenResponse(token: string, expiresIn = 36000) {
  return new Response(JSON.stringify({ access_token: token, token_type: 'Bearer', expires_in: expiresIn }))
}

function issuingTokens() {
  let issued = 0
  return vi.fn<typeof fetch>(async () => tokenResponse(`tok-${++issued}`))
}

describe('Openverse API key', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
  })

  it('has no key or token until one is saved', async () => {
    const fetchFn = issuingTokens()
    expect(savedOpenverseKey()).toBeNull()
    expect(await getAccessToken({ fetchFn })).toBeNull()
    expect(fetchFn).not.toHaveBeenCalled()
  })

  it('checks the key by requesting a client-credentials token before saving it', async () => {
    const fetchFn = issuingTokens()
    await saveOpenverseKey(key, { remember: true, fetchFn })

    const [url, init] = fetchFn.mock.calls[0]
    expect(String(url)).toBe(TOKEN_URL)
    expect(init?.method).toBe('POST')
    expect(new Headers(init?.headers).get('Content-Type')).toBe('application/x-www-form-urlencoded')
    expect(Object.fromEntries(new URLSearchParams(String(init?.body)))).toEqual({
      grant_type: 'client_credentials',
      client_id: 'my-id',
      client_secret: 'my-secret',
    })
    expect(savedOpenverseKey()).toEqual({ clientId: 'my-id', remembered: true })
  })

  it('remembers the key on this device only when asked, otherwise just for this tab', async () => {
    await saveOpenverseKey(key, { remember: true, fetchFn: issuingTokens() })
    expect(localStorage.getItem(STORAGE_KEY)).not.toBeNull()
    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull()

    await saveOpenverseKey(key, { remember: false, fetchFn: issuingTokens() })
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
    expect(sessionStorage.getItem(STORAGE_KEY)).not.toBeNull()
    expect(savedOpenverseKey()).toEqual({ clientId: 'my-id', remembered: false })
  })

  it('never stores the key in a cookie', async () => {
    await saveOpenverseKey(key, { remember: true, fetchFn: issuingTokens() })
    expect(document.cookie).not.toContain('my-secret')
    expect(document.cookie).not.toContain('tok-1')
  })

  it.each([
    ['rejected', () => Promise.resolve(new Response('{"error":"invalid_client"}', { status: 401 }))],
    ['network', () => Promise.reject(new TypeError('Failed to fetch'))],
  ])('does not save a key that fails the check (%s)', async (reason, respond) => {
    const fetchFn = vi.fn<typeof fetch>(respond)
    const attempt = saveOpenverseKey(key, { remember: true, fetchFn })

    await expect(attempt).rejects.toBeInstanceOf(OpenverseKeyError)
    await expect(attempt).rejects.toMatchObject({ reason })
    expect(savedOpenverseKey()).toBeNull()
    expect(localStorage.length + sessionStorage.length).toBe(0)
  })

  it('reuses the cached token until a minute before it expires, then fetches a new one', async () => {
    let now = 0
    const fetchFn = issuingTokens()
    await saveOpenverseKey(key, { remember: true, fetchFn, now: () => now })

    now = 35000 * 1000
    expect(await getAccessToken({ fetchFn, now: () => now })).toBe('tok-1')
    expect(fetchFn).toHaveBeenCalledTimes(1)

    now = 35950 * 1000
    expect(await getAccessToken({ fetchFn, now: () => now })).toBe('tok-2')
    expect(fetchFn).toHaveBeenCalledTimes(2)
    expect(await getAccessToken({ fetchFn, now: () => now })).toBe('tok-2')
    expect(fetchFn).toHaveBeenCalledTimes(2)
  })

  it('keeps the refreshed token in the same storage as the key', async () => {
    let now = 0
    await saveOpenverseKey(key, { remember: false, fetchFn: issuingTokens(), now: () => now })
    now = 40000 * 1000
    await getAccessToken({ fetchFn: issuingTokens(), now: () => now })

    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
    expect(sessionStorage.getItem(STORAGE_KEY)).toContain('tok-1')
  })

  it('falls back to anonymous (no token) when a refresh fails, keeping the key', async () => {
    let now = 0
    await saveOpenverseKey(key, { remember: true, fetchFn: issuingTokens(), now: () => now })
    now = 40000 * 1000
    const failing = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('Failed to fetch'))

    expect(await getAccessToken({ fetchFn: failing, now: () => now })).toBeNull()
    expect(savedOpenverseKey()).not.toBeNull()
  })

  it('fetches a fresh token after the cached one is dropped', async () => {
    const fetchFn = issuingTokens()
    await saveOpenverseKey(key, { remember: true, fetchFn })
    dropAccessToken()

    expect(await getAccessToken({ fetchFn })).toBe('tok-2')
  })

  it('removes the key and token from every storage', async () => {
    await saveOpenverseKey(key, { remember: true, fetchFn: issuingTokens() })
    sessionStorage.setItem(STORAGE_KEY, localStorage.getItem(STORAGE_KEY)!)
    removeOpenverseKey()

    expect(savedOpenverseKey()).toBeNull()
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it('ignores unreadable stored data', async () => {
    localStorage.setItem(STORAGE_KEY, '{not json')
    expect(savedOpenverseKey()).toBeNull()
    expect(await getAccessToken({ fetchFn: issuingTokens() })).toBeNull()
  })
})
