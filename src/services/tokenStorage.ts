export interface AuthTokens {
  accessToken: string
  refreshToken: string
  accessTokenExpiresAt: string
  refreshTokenExpiresAt: string
}

const KEY = 'auth-tokens'

// Storage can be unavailable (private mode, blocked site data), so every access is guarded
function read(): AuthTokens | null {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as AuthTokens) : null
  } catch {
    return null
  }
}

// Cached so get() returns a stable reference, which useSyncExternalStore requires
let current = read()
const listeners = new Set<() => void>()

function update(tokens: AuthTokens | null) {
  current = tokens
  listeners.forEach((listener) => listener())
}

// Another tab refreshed or logged out: pick up its tokens so this tab doesn't reuse a rotated one
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === KEY || event.key === null) update(read())
  })
}

export const tokenStorage = {
  get(): AuthTokens | null {
    return current
  },
  set(tokens: AuthTokens) {
    try {
      localStorage.setItem(KEY, JSON.stringify(tokens))
    } catch {
      // Session then only lasts until reload
    }
    update(tokens)
  },
  clear() {
    try {
      localStorage.removeItem(KEY)
    } catch {
      // Nothing stored to clear
    }
    update(null)
  },
  // Re-reads storage now instead of waiting for the cross-tab `storage` event to arrive
  sync(): AuthTokens | null {
    const latest = read()
    if (JSON.stringify(latest) !== JSON.stringify(current)) update(latest)
    return current
  },
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}

export const isExpired = (isoDate: string, skewMs = 0) => Date.parse(isoDate) - skewMs <= Date.now()
