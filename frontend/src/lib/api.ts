import axios, { AxiosError, type AxiosInstance, type AxiosRequestConfig, type AxiosResponse } from 'axios'
import type { ApiErrorResponse } from '@/types/api.types'

const DEFAULT_NESTJS_API_BASE_URL = 'https://api.tyushop.blog/api/v1'

const normalizeBaseUrl = (value: string): string => value.replace(/\/+$/, '')

const getApiBaseUrl = (): string => {
  // The deployed NestJS API is the single browser-facing API. Local development
  // can still override it with VITE_API_BASE_URL when required.
  return normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL?.trim() || DEFAULT_NESTJS_API_BASE_URL)
}

export const API_BASE_URL = getApiBaseUrl()
export const API_ORIGIN = API_BASE_URL.replace(/\/api\/v1\/?$/, '')
// Public catalog reads must use the same NestJS origin as authenticated and
// mutating requests. Keeping one NestJS origin prevents silent API bypasses.
export const PUBLIC_API_BASE_URL = normalizeBaseUrl(
  import.meta.env.VITE_PUBLIC_API_BASE_URL?.trim() || API_BASE_URL,
)
// Sanctum CSRF cookie endpoint is served by NestJS.
const BACKEND_ROOT = API_ORIGIN
let csrfReady = false
let csrfRequest: Promise<void> | null = null
let isRedirectingToLogin = false
const CSRF_REQUEST_TIMEOUT_MS = 10000
const SERVER_STATUS_EVENT = 'tyushop:server-status'

type ApiRequestConfig = AxiosRequestConfig & {
  /** Retry a mutation against the direct Railway API when the custom API edge gives no response. */
  retryOnNetworkFailure?: boolean
  /** Use the direct Railway API first, then fall back to the custom API domain. */
  preferPublicApi?: boolean
  /** Do not show the blocking outage modal for an intentional diagnostic probe. */
  suppressServerStatus?: boolean
}

const PUBLIC_AUTH_PATHS = [
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-otp',
]

const hasExpiredSession = (): boolean => {
  try {
    return Boolean(localStorage.getItem('tyushop_auth_user'))
  } catch {
    return false
  }
}

const clearExpiredSessionAndRedirect = (): void => {
  if (typeof window === 'undefined' || isRedirectingToLogin || !hasExpiredSession()) return

  const currentPath = `${window.location.pathname}${window.location.search}${window.location.hash}`
  const isPublicAuthPage = PUBLIC_AUTH_PATHS.includes(window.location.pathname)
  if (isPublicAuthPage) return

  isRedirectingToLogin = true
  try {
    localStorage.removeItem('tyushop_auth_token')
    localStorage.removeItem('tyushop_auth_user')
    window.dispatchEvent(new Event('tyushop-auth-changed'))
  } catch {
    // Continue to login even if browser storage is unavailable.
  }

  window.location.replace(`/login?redirect=${encodeURIComponent(currentPath || '/')}`)
}

/**
 * First-Party authenticated Axios instance
 * In accordance with OWASP ASVS and Module 1 Security requirements:
 * - Credentials and session cookies are HttpOnly and managed by the browser.
 * - No authentication tokens are ever stored in localStorage or sessionStorage.
 */
export const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  // Railway cold starts and database-backed catalog queries can take 10–20 seconds.
  // Keep the request alive long enough for a cold API instance to respond; individual
  // catalog reads also retry transient failures in product.service.ts.
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
  withCredentials: true,
  withXSRFToken: true,
})

/**
 * Lightweight client for public catalog reads.
 *
 * It intentionally avoids cookies, CSRF, and custom request headers so these
 * GET requests do not need an extra CORS preflight round trip.
 */
export const publicApiClient: AxiosInstance = axios.create({
  baseURL: PUBLIC_API_BASE_URL,
  timeout: 20000,
  headers: {
    Accept: 'application/json',
  },
  withCredentials: false,
})

/**
 * Standardize error responses from backend API without leaking sensitive debug data.
 */
export function normalizeApiError(error: unknown): ApiErrorResponse {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<any>
    if (axiosError.response) {
      const data = axiosError.response.data
      const responseRequestId = String(axiosError.response.headers?.['x-request-id'] || '').trim()
      const validationErrors = data?.errors as Record<string, unknown> | undefined
      const validationMessage = validationErrors
        ? Object.values(validationErrors)
            .flatMap((value) => Array.isArray(value) ? value : [value])
            .filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
            .join(' ')
        : ''

      // API responses can put a useful message in `errors`, `error`, or
      // a nested data envelope. Keep the first actionable server explanation
      // instead of replacing every failed CRUD action with a generic toast.
      const message = [
        data?.message,
        data?.error,
        validationMessage,
        data?.data?.message,
      ].find((value): value is string => typeof value === 'string' && value.trim().length > 0)

      // The API may use the generic message "The given data was invalid."
      // for 422 responses. Prefer the field-level explanation in that case so
      // upload and CRUD forms show the real failing key to the user.
      const isGenericValidationMessage =
        typeof message === 'string' &&
        ['The given data was invalid.', 'The given data was invalid'].includes(message.trim())
      const actionableMessage = isGenericValidationMessage && validationMessage
        ? `${message} ${validationMessage}`
        : message

      return {
        status: 'error',
        message: actionableMessage || `Request failed with status ${axiosError.response.status}`,
        errors: validationErrors as ApiErrorResponse['errors'],
        code: axiosError.response.status,
        security_code: typeof data?.code === 'string' ? data.code : undefined,
        reason: typeof data?.reason === 'string' ? data.reason : undefined,
        retry_after: Number(data?.retry_after ?? data?.retryAfter ?? 0) || undefined,
        blocked_until: typeof data?.blocked_until === 'string' ? data.blocked_until : undefined,
        request_id: typeof data?.request_id === 'string' ? data.request_id : responseRequestId || undefined,
      }
    } else if (axiosError.request) {
      return {
        status: 'error',
        message: 'No response received from the TYUSHOP API server. Please check your backend connection.',
        code: 0,
      }
    }
  }

  return {
    status: 'error',
    message: error instanceof Error ? error.message : 'An unexpected error occurred.',
    code: 500,
  }
}

function announceServerStatus(error: ApiErrorResponse, suppressServerStatus = false): void {
  if (typeof window === 'undefined') return
  if (suppressServerStatus) return
  // Local development can intentionally run without PostgreSQL/Redis. Do not
  // cover the UI with the production outage modal for those expected local
  // dependency failures; production keeps the full status protection.
  if (import.meta.env.DEV && ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname)) return

  const status = Number(error.code || 0)
  const isSecurityResponse = status === 429
  const isServerUnavailable = status === 0 || [502, 503, 504].includes(status)
  if (!isSecurityResponse && !isServerUnavailable) return

  window.dispatchEvent(new CustomEvent(SERVER_STATUS_EVENT, {
    detail: {
      kind: isSecurityResponse ? 'security' : 'maintenance',
      blocked: error.security_code === 'SECURITY_BLOCKED',
      message: error.message,
      reason: error.reason,
      retryAfter: error.retry_after,
      blockedUntil: error.blocked_until,
      requestId: error.request_id,
      status,
    },
  }))
}

// Public catalog reads use a separate client to avoid authenticated CORS
// preflights. Keep the same service-status UX for those requests as well.
publicApiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error: AxiosError) => {
    announceServerStatus(normalizeApiError(error))
    return Promise.reject(error)
  },
)

/**
 * Initialize the NestJS-compatible CSRF cookie before mutating requests.
 */
export async function initCsrf(): Promise<void> {
  if (csrfReady) return
  if (csrfRequest) return csrfRequest

  csrfRequest = axios
    .get(`${BACKEND_ROOT}/sanctum/csrf-cookie`, {
      withCredentials: true,
      headers: {
        Accept: 'application/json',
      },
      timeout: CSRF_REQUEST_TIMEOUT_MS,
    })
    .then(() => {
      csrfReady = true
    })
    .catch((error) => {
      console.warn('Failed to obtain CSRF cookie from Sanctum:', error)
    })
    .finally(() => {
      csrfRequest = null
    })

  return csrfRequest
}

// Request Interceptor: browser sessions use HttpOnly cookie credentials.
apiClient.interceptors.request.use(
  (config) => {
    // Never read or attach bearer tokens from browser storage. The server
    // authenticates the HttpOnly tyushop_session cookie instead.
    return config
  },
  (error) => Promise.reject(normalizeApiError(error))
)

// Response Interceptor: Safe 401 & 419 Handling
apiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error: AxiosError) => {
    const status = error.response?.status
    const normalized = normalizeApiError(error)
    announceServerStatus(normalized, Boolean((error.config as ApiRequestConfig | undefined)?.suppressServerStatus))

    if (status === 419) {
      // CSRF token mismatch / expired: refresh the cookie and retry the same
      // request exactly once. This protects dashboard mutations that call the
      // shared API helper directly.
      const requestConfig = error.config as (AxiosRequestConfig & { _csrfRetried?: boolean }) | undefined
      if (requestConfig && !requestConfig._csrfRetried) {
        console.warn('[Security] CSRF session expired. Retrying request after refreshing Sanctum CSRF cookie.')
        requestConfig._csrfRetried = true
        csrfReady = false
        await initCsrf()
        return apiClient.request(requestConfig)
      }
    } else if (status === 401) {
      // Session expired or unauthenticated
      console.warn('[Security] Unauthorized access. Clearing the expired session and redirecting to login.')
      clearExpiredSessionAndRedirect()
    }

    return Promise.reject(normalized)
  }
)

/**
 * Type-safe API helper methods
 */
export const api = {
  get: async <T>(url: string, config?: ApiRequestConfig): Promise<T> => {
    const { retryOnNetworkFailure = false, preferPublicApi = false, ...requestConfig } = config || {}
    const primaryBaseUrl = preferPublicApi ? PUBLIC_API_BASE_URL : API_BASE_URL
    const fallbackBaseUrl = preferPublicApi ? API_BASE_URL : PUBLIC_API_BASE_URL

    try {
      return await apiClient
        .get<T>(url, { ...requestConfig, baseURL: primaryBaseUrl })
        .then((res) => res.data)
    } catch (error) {
      const noResponse = Boolean(
        error && typeof error === 'object' && 'code' in error && (error as { code?: number }).code === 0
      )

      if (!retryOnNetworkFailure || !noResponse || primaryBaseUrl === fallbackBaseUrl) {
        throw error
      }

      return apiClient
        .get<T>(url, { ...requestConfig, baseURL: fallbackBaseUrl })
        .then((res) => res.data)
    }
  },

  post: async <T>(url: string, data?: any, config?: ApiRequestConfig): Promise<T> => {
    const { retryOnNetworkFailure = false, preferPublicApi = false, ...requestConfig } = config || {}
    const primaryBaseUrl = preferPublicApi ? PUBLIC_API_BASE_URL : API_BASE_URL
    const fallbackBaseUrl = preferPublicApi ? API_BASE_URL : PUBLIC_API_BASE_URL

    // Bearer-authenticated requests do not need a Sanctum cookie. Skipping
    // the custom-domain CSRF round trip keeps the direct Railway fallback
    // genuinely direct for slow or unhealthy edge routes.
    if (!preferPublicApi) {
      await initCsrf()
    }

    try {
      return await apiClient
        .post<T>(url, data, { ...requestConfig, baseURL: primaryBaseUrl })
        .then((res) => res.data)
    } catch (error) {
      const noResponse = Boolean(
        error && typeof error === 'object' && 'code' in error && (error as { code?: number }).code === 0
      )

      if (!retryOnNetworkFailure || !noResponse || primaryBaseUrl === fallbackBaseUrl) {
        throw error
      }

      // Checkout sends an idempotency key, so retrying the same payload is safe
      // when the first request was processed but its response was lost at the edge.
      return apiClient
        .post<T>(url, data, { ...requestConfig, baseURL: fallbackBaseUrl })
        .then((res) => res.data)
    }
  },

  put: async <T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> => {
    await initCsrf()
    return apiClient.put<T>(url, data, config).then((res) => res.data)
  },

  patch: async <T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> => {
    await initCsrf()
    return apiClient.patch<T>(url, data, config).then((res) => res.data)
  },

  delete: async <T>(url: string, config?: AxiosRequestConfig): Promise<T> => {
    await initCsrf()
    return apiClient.delete<T>(url, config).then((res) => res.data)
  },
}

export default apiClient
