import axios, { isAxiosError, type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { isExpired, tokenStorage, type AuthTokens } from './tokenStorage'

declare module 'axios' {
  interface AxiosRequestConfig {
    // The endpoint answers 401 for a business reason (e.g. a wrong current password), not an
    // expired session, so the 401 handler must not refresh or end the session
    expectedAuthError?: boolean
    // Retry bookkeeping. Kept on the config because a re-sent request gets a new config object
    // (so a WeakSet of configs never matches it) while custom fields are carried over.
    authRetried?: boolean
    rateLimitRetries?: number
  }
}

export interface ApiResponse<T> {
  success: boolean
  message?: string
  data: T
  errors?: Record<string, string[]>
}

// false = call the backend; anything else = in-memory dummy data (see mockDb.ts)
export const MOCK_API_ENABLED = import.meta.env.VITE_USE_MOCK_API !== 'false'

// Sent on login/refresh so the backend can label the session
export const DEVICE_NAME = 'browser'

// The backend authenticates with bearer tokens only (docs/specs/user-authentication.md),
// so no cookies or CSRF headers are sent. In dev, /api is proxied by Vite (see vite.config.ts).
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api',
})

// Unwraps `{ success, data }` envelopes; passes through bare payloads unchanged
export function unwrap<T>(response: { data: ApiResponse<T> | T }): T {
  const body = response.data
  if (body && typeof body === 'object' && 'data' in body && 'success' in body) {
    return (body as ApiResponse<T>).data
  }
  return body as T
}

// Drops the stored session; AuthProvider sees the change and RequireAuth sends the user to login
export function handleUnauthorized() {
  tokenStorage.clear()
}

// Endpoints that run without a session; everything else (incl. logout) needs a fresh access token
const PUBLIC_AUTH_PATHS = ['/auth/login', '/auth/register', '/auth/refresh']
const isPublicAuthCall = (url = '') => PUBLIC_AUTH_PATHS.some((path) => url.startsWith(path))

// Refresh slightly early so a token doesn't expire between the check and the server
const EXPIRY_SKEW_MS = 30_000

async function requestNewTokens(refreshToken: string) {
  const body = unwrap<{ tokens?: AuthTokens } & Partial<AuthTokens>>(
    await api.post('/auth/refresh', { refreshToken }, { headers: { 'X-Device-Name': DEVICE_NAME } }),
  )
  return (body.tokens ?? body) as AuthTokens
}

// The backend treats reuse of an already rotated refresh token as theft and revokes every
// session of the user. So refreshes are serialized across tabs (Web Locks), and a tab that
// waited re-reads storage: if another tab already rotated the token, it uses that result.
async function rotate(staleRefreshToken: string): Promise<string | null> {
  const stored = tokenStorage.sync()
  if (!stored) return null
  if (stored.refreshToken !== staleRefreshToken && !isExpired(stored.accessTokenExpiresAt, EXPIRY_SKEW_MS)) {
    return stored.accessToken
  }
  if (isExpired(stored.refreshTokenExpiresAt)) {
    handleUnauthorized()
    return null
  }
  try {
    const tokens = await requestNewTokens(stored.refreshToken)
    tokenStorage.set(tokens)
    return tokens.accessToken
  } catch (error) {
    // Only a rejected token ends the session; a network blip keeps it for the next attempt
    if (isAxiosError(error) && (error.response?.status === 401 || error.response?.status === 400)) {
      handleUnauthorized()
      return null
    }
    throw error
  }
}

let refreshing: Promise<string | null> | null = null

function refreshAccessToken(staleRefreshToken: string): Promise<string | null> {
  refreshing ??= (
    typeof navigator !== 'undefined' && navigator.locks
      ? navigator.locks.request('auth-refresh', () => rotate(staleRefreshToken))
      : rotate(staleRefreshToken)
  ).finally(() => {
    refreshing = null
  })
  return refreshing
}

api.interceptors.request.use(async (config) => {
  if (isPublicAuthCall(config.url) || config.headers.has('Authorization')) return config
  let tokens = tokenStorage.get()
  if (tokens && !MOCK_API_ENABLED && isExpired(tokens.accessTokenExpiresAt, EXPIRY_SKEW_MS)) {
    await refreshAccessToken(tokens.refreshToken)
    tokens = tokenStorage.get()
  }
  if (tokens) config.headers.set('Authorization', `Bearer ${tokens.accessToken}`)
  return config
})

// The backend's rate limiter allows 10 requests/s server-wide and 5/s per endpoint, so a page that
// loads several things at once can be rejected. The limiter answers before the endpoint runs,
// which makes retrying safe for any method.
const RATE_LIMIT_RETRIES = 2

async function retryRateLimited(error: AxiosError, config: InternalAxiosRequestConfig) {
  const attempt = config.rateLimitRetries ?? 0
  if (attempt >= RATE_LIMIT_RETRIES) return Promise.reject(error)
  config.rateLimitRetries = attempt + 1
  // The window is one second; jitter keeps parallel retries from colliding again
  const retryAfter = Number(error.response?.headers['retry-after'])
  const waitMs = (retryAfter > 0 ? retryAfter * 1000 : 1000) + Math.random() * 500
  await new Promise((resolve) => setTimeout(resolve, waitMs))
  return api.request(config)
}

// Safety net for tokens revoked or expired server-side despite the proactive refresh above
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config
    if (config && error.response?.status === 429) return retryRateLimited(error, config)
    if (error.response?.status !== 401 || !config || config.expectedAuthError || isPublicAuthCall(config.url)) {
      return Promise.reject(error)
    }
    const tokens = tokenStorage.get()
    if (tokens && !config.authRetried) {
      config.authRetried = true
      const accessToken = await refreshAccessToken(tokens.refreshToken)
      if (accessToken) {
        config.headers.set('Authorization', `Bearer ${accessToken}`)
        return api.request(config)
      }
    }
    handleUnauthorized()
    return Promise.reject(error)
  },
)
