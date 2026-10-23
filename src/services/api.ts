import axios, { type AxiosError } from 'axios'

export interface ApiResponse<T> {
  success: boolean
  message?: string
  data: T
  errors?: Record<string, string[]>
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api',
  withCredentials: true,
  withXSRFToken: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
})

// Unwraps `{ success, data }` envelopes; passes through bare payloads unchanged
export function unwrap<T>(response: { data: ApiResponse<T> | T }): T {
  const body = response.data
  if (body && typeof body === 'object' && 'data' in body && 'success' in body) {
    return (body as ApiResponse<T>).data
  }
  return body as T
}

// The XSRF-TOKEN cookie is sent by axios as X-XSRF-TOKEN. Only a plain token from
// a <meta name="csrf-token"> tag belongs in X-CSRF-TOKEN; putting the cookie value
// there would shadow X-XSRF-TOKEN and fail server-side validation.
function getMetaCsrfToken(): string | null {
  if (typeof document === 'undefined') return null
  return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || null
}

api.interceptors.request.use((config) => {
  const csrfToken = getMetaCsrfToken()
  if (csrfToken && !config.headers.has('X-CSRF-TOKEN')) {
    config.headers.set('X-CSRF-TOKEN', csrfToken)
  }
  return config
})

export type UnauthorizedHandler = () => void
let onUnauthorized: UnauthorizedHandler | null = null

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  onUnauthorized = handler
}

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      onUnauthorized?.()
    }
    return Promise.reject(error)
  },
)
