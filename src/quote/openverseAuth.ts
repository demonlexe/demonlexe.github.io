/**
 * The user's own Openverse API key, kept only in this browser. It is stored in
 * Web Storage rather than a cookie so it is never sent to this site's server,
 * and it is only ever sent to api.openverse.org.
 */

const TOKEN_URL = 'https://api.openverse.org/v1/auth_tokens/token/'
const STORAGE_KEY = 'quote.openverseKey'
/** Fetch a new token this long before Openverse says the current one expires. */
const EXPIRY_MARGIN_MS = 60_000

export interface OpenverseKey {
  clientId: string
  clientSecret: string
}

interface StoredKey extends OpenverseKey {
  accessToken: string
  /** Epoch milliseconds. */
  expiresAt: number
}

interface AuthOptions {
  fetchFn?: typeof fetch
  now?: () => number
}

export class OpenverseKeyError extends Error {
  readonly reason: 'rejected' | 'network'

  constructor(reason: 'rejected' | 'network') {
    super(reason === 'rejected' ? 'Openverse rejected the API key' : "Couldn't reach Openverse")
    this.name = 'OpenverseKeyError'
    this.reason = reason
  }
}

function storages(): Storage[] {
  try {
    return [localStorage, sessionStorage]
  } catch {
    return []
  }
}

function read(): { key: StoredKey; storage: Storage } | null {
  for (const storage of storages()) {
    try {
      const raw = storage.getItem(STORAGE_KEY)
      if (!raw) continue
      const key = JSON.parse(raw) as StoredKey
      if (typeof key.clientId === 'string' && typeof key.clientSecret === 'string') return { key, storage }
    } catch {
      // Unreadable or blocked storage counts as no key.
    }
  }
  return null
}

async function requestToken(
  key: OpenverseKey,
  { fetchFn = fetch, now = Date.now }: AuthOptions,
): Promise<Pick<StoredKey, 'accessToken' | 'expiresAt'>> {
  let response: Response
  try {
    response = await fetchFn(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: key.clientId,
        client_secret: key.clientSecret,
      }).toString(),
    })
  } catch {
    throw new OpenverseKeyError('network')
  }
  if (!response.ok) throw new OpenverseKeyError(response.status < 500 ? 'rejected' : 'network')

  const body = (await response.json()) as { access_token: string; expires_in: number }
  return { accessToken: body.access_token, expiresAt: now() + body.expires_in * 1000 }
}

/** The saved key's public part, or null. The secret is never handed back to the UI. */
export function savedOpenverseKey(): { clientId: string; remembered: boolean } | null {
  const saved = read()
  if (!saved) return null
  return { clientId: saved.key.clientId, remembered: saved.storage === storages()[0] }
}

/**
 * Checks the key by requesting a token, then saves both. `remember` keeps them
 * across browser restarts; otherwise they last only as long as this tab.
 */
export async function saveOpenverseKey(
  key: OpenverseKey,
  { remember, ...options }: AuthOptions & { remember: boolean },
): Promise<void> {
  const token = await requestToken(key, options)
  removeOpenverseKey()
  const [local, session] = storages()
  ;(remember ? local : session)?.setItem(STORAGE_KEY, JSON.stringify({ ...key, ...token } satisfies StoredKey))
}

export function removeOpenverseKey(): void {
  for (const storage of storages()) {
    try {
      storage.removeItem(STORAGE_KEY)
    } catch {
      // Nothing to remove from blocked storage.
    }
  }
}

/** A valid access token for the saved key, or null to search anonymously. */
export async function getAccessToken(options: AuthOptions = {}): Promise<string | null> {
  const saved = read()
  if (!saved) return null
  const now = options.now ?? Date.now
  if (saved.key.accessToken && now() < saved.key.expiresAt - EXPIRY_MARGIN_MS) return saved.key.accessToken

  try {
    const token = await requestToken(saved.key, options)
    saved.storage.setItem(STORAGE_KEY, JSON.stringify({ ...saved.key, ...token }))
    return token.accessToken
  } catch {
    return null
  }
}

/** Forgets the cached token (e.g. after Openverse rejects it) but keeps the key. */
export function dropAccessToken(): void {
  const saved = read()
  if (!saved) return
  saved.storage.setItem(STORAGE_KEY, JSON.stringify({ ...saved.key, accessToken: '', expiresAt: 0 }))
}
