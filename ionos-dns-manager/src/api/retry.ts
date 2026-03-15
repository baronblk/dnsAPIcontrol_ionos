import type { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios'

const MAX_RETRIES = 3
const RETRY_STATUS_CODES = new Set([429, 502, 503, 504])

interface RetryConfig extends InternalAxiosRequestConfig {
  __retryCount?: number
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function attachRetryInterceptor(client: AxiosInstance): void {
  client.interceptors.response.use(undefined, async (error: AxiosError) => {
    const config = error.config as RetryConfig | undefined
    if (!config) return Promise.reject(error)

    const retryCount = config.__retryCount ?? 0
    const status = error.response?.status ?? 0
    const isRetryable =
      RETRY_STATUS_CODES.has(status) ||
      error.code === 'ERR_NETWORK' ||
      error.code === 'ECONNABORTED'

    // Only retry idempotent methods or network errors
    const method = (config.method ?? '').toUpperCase()
    const isSafe = ['GET', 'HEAD', 'OPTIONS', 'PUT', 'DELETE'].includes(method)

    if (!isRetryable || !isSafe || retryCount >= MAX_RETRIES) {
      return Promise.reject(error)
    }

    config.__retryCount = retryCount + 1

    // Exponential backoff: 1s, 2s, 4s
    const backoff = Math.pow(2, retryCount) * 1000
    await delay(backoff)

    return client.request(config)
  })
}
