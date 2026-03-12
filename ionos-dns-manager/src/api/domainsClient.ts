import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { useApiKeyStore } from '@/store/apiKeyStore'
import type { ApiError } from '@/types/dns'

export const DOMAINS_BASE_URL = '/api-domains'

export const domainsClient = axios.create({
  baseURL: DOMAINS_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
})

// Inject API key on every request
domainsClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const authHeader = useApiKeyStore.getState().getAuthHeader()
    if (authHeader) {
      config.headers['X-API-Key'] = authHeader
    }
    return config
  },
  (error: unknown) => Promise.reject(error)
)

// Normalize errors into ApiError shape
domainsClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const apiError: ApiError = {
      status: error.response?.status ?? 0,
      message: 'An unexpected error occurred',
    }

    if (error.response) {
      const data = error.response.data as Record<string, unknown>
      apiError.message =
        (data?.message as string) ??
        (data?.error as string) ??
        `HTTP ${error.response.status}`
      apiError.code = data?.code as string

      if (error.response.status === 401) {
        apiError.message =
          'Invalid API key. Please check your credentials in Settings.'
      } else if (error.response.status === 403) {
        apiError.message =
          'Access forbidden. Your API key may lack required permissions.'
      } else if (error.response.status === 404) {
        apiError.message = 'Domain not found.'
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
