import { api } from '@/lib/api'
import type { HealthDetailsResponse, HealthResponse } from '@/types/api.types'

export const healthService = {
  /**
   * Basic health check returning { status: 'ok', application: 'MegaCommerce API' }
   */
  checkHealth: async (): Promise<HealthResponse> => {
    return api.get<HealthResponse>('/health')
  },

  /**
   * Detailed dependency readiness check (PostgreSQL, Redis, Storage)
   */
  checkReadiness: async (): Promise<HealthDetailsResponse> => {
    // Readiness is a diagnostic endpoint. A degraded optional dependency
    // should be shown on the diagnostics page, not block the storefront.
    return api.get<HealthDetailsResponse>('/health/ready', {
      // A dependency can be degraded while the API itself is reachable. Keep
      // the diagnostic payload available to this hook instead of converting
      // the expected 503 into a global outage modal.
      validateStatus: (status) => (status >= 200 && status < 400) || status === 503,
      suppressServerStatus: true,
    })
  },
}

