import axios, { type AxiosError } from 'axios'
import { attachRetryInterceptor } from './retry'
import { useApiKeyStore } from '@/store/apiKeyStore'
import type { ApiError } from '@/types/dns'

export const IONOS_BASE_URL = '/api'

export const apiClient = axios.create({
  baseURL: IONOS_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
})

attachRetryInterceptor(apiClient)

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
      // Session expired — our backend sets X-Auth-Required on its own 401 responses.
      // A proxied IONOS 401 will not carry this header.
      if (
        error.response.status === 401 &&
        error.response.headers['x-auth-required'] === 'true'
      ) {
        window.location.href = '/login'
        return Promise.reject(apiError)
      }

      const data = error.response.data
      const body = typeof data === 'object' && data !== null ? (data as Record<string, unknown>) : {}
      apiError.message =
        (typeof body.message === 'string' ? body.message : undefined) ??
        (typeof body.error === 'string' ? body.error : undefined) ??
        `HTTP ${error.response.status}`
      if (typeof body.code === 'string') apiError.code = body.code

      if (error.response.status === 401) {
        apiError.message = 'Invalid API key. Please check your credentials in Profile.'
        useApiKeyStore.getState().setConnectionStatus('disconnected')
      } else if (
        error.response.status === 400 &&
        typeof body.error === 'string' &&
        body.error.includes('credentials not configured')
      ) {
        apiError.message = 'IONOS API credentials not configured. Please add them in your Profile.'
        useApiKeyStore.getState().setConnectionStatus('disconnected')
      } else if (error.response.status === 403) {
        apiError.message = 'Access forbidden. Your API key may lack required permissions.'
        useApiKeyStore.getState().setConnectionStatus('disconnected')
      } else if (error.response.status === 404) {
        apiError.message = 'Resource not found.'
      } else if (error.response.status === 429) {
        apiError.message = 'Rate limit exceeded. Please wait before retrying.'
      }
    } else if (error.code === 'ERR_NETWORK' || error.code === 'ECONNABORTED') {
      apiError.message = 'Network error. Check your internet connection.'
      apiError.status = 0
    }

    return Promise.reject(apiError)
  },
)
