import axios, { type AxiosError } from 'axios'
import { attachRetryInterceptor } from './retry'
import { useApiKeyStore } from '@/store/apiKeyStore'
import type { ApiError } from '@/types/dns'

export const IONOS_BASE_URL = '/api'

export const apiClient = axios.create({
  baseURL: IONOS_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
})

// X-API-Key is injected server-side by nginx via the IONOS_API_KEY environment variable

// Retry transient errors before normalizing (must be registered before error normalizer)
attachRetryInterceptor(apiClient)

// Normalize errors into ApiError shape + auto-update global connection status
apiClient.interceptors.response.use(
  (response) => {
    useApiKeyStore.getState().setConnectionStatus('connected')
    return response
  },
  (error: AxiosError) => {
    const apiError: ApiError = {
      status: error.response?.status ?? 0,
      message: 'An unexpected error occurred',
    }

    if (error.response) {
      const data = error.response?.data
      const body =
        typeof data === 'object' && data !== null
          ? (data as Record<string, unknown>)
          : {}
      apiError.message =
        (typeof body.message === 'string' ? body.message : undefined) ??
        (typeof body.error === 'string' ? body.error : undefined) ??
        `HTTP ${error.response.status}`
      if (typeof body.code === 'string') {
        apiError.code = body.code
      }

      if (error.response.status === 401) {
        apiError.message =
          'Invalid API key. Please check your credentials in Settings.'
        useApiKeyStore.getState().setConnectionStatus('disconnected')
      } else if (error.response.status === 403) {
        apiError.message =
          'Access forbidden. Your API key may lack required permissions.'
        useApiKeyStore.getState().setConnectionStatus('disconnected')
      } else if (error.response.status === 404) {
        apiError.message = 'Resource not found.'
      } else if (error.response.status === 429) {
        apiError.message = 'Rate limit exceeded. Please wait before retrying.'
      }
    } else if (
      error.code === 'ERR_NETWORK' ||
      error.code === 'ECONNABORTED'
    ) {
      apiError.message = 'Network error. Check your internet connection.'
      apiError.status = 0
    }

    return Promise.reject(apiError)
  }
)
