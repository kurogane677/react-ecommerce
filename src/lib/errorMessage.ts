import { isAxiosError } from 'axios'

// Used when the backend answers without a `message` (e.g. a bare 404 for an unmapped route)
const statusMessages: Record<number, string> = {
  403: "You don't have permission to do that",
  404: 'This feature is not available on the server yet',
  429: 'Too many attempts. Please wait a moment and try again',
}

// Prefers the backend's `message`, then the first validation error, then a message for the status
export function errorMessage(error: unknown) {
  if (isAxiosError<{ message?: string; errors?: Record<string, string[]> }>(error)) {
    if (!error.response) return "Can't reach the server. Check your connection and try again"
    const { data, status } = error.response
    const validation = Object.values(data?.errors ?? {})[0]?.[0]
    // "Validation failed" alone says less than the field message behind it
    if (validation && (!data?.message || data.message === 'Validation failed')) return validation
    if (data?.message) return data.message
    if (status >= 500) return 'The server ran into a problem. Please try again later'
    return statusMessages[status] ?? error.message
  }
  return error instanceof Error ? error.message : 'Something went wrong'
}
