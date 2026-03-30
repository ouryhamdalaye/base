import axios, { type AxiosError } from 'axios'

import { getBearerToken } from '@/lib/auth-bearer-token'
import { handleHttpError } from '@/lib/errors'
import { env } from '@/lib/env/client'

// Create an Axios instance with a predefined base URL and timeout
const apiAxios = axios.create({
  adapter: 'fetch',
  // Call backend directly on both server and browser to avoid rewrite/proxy
  // dropping auth headers on protected endpoints.
  baseURL: env.NEXT_PUBLIC_API_URL,
  timeout: 30090,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json'
  }
})

// Add the Better Auth bearer token to protected API requests.
apiAxios.interceptors.request.use(
  async (config) => {
    const token = getBearerToken()
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Normalize HTTP errors: log in dev, user-friendly message, Sentry-ready
apiAxios.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const url = error.config?.url
    const method = error.config?.method
    if (!error.response) {
      const status = error.code === 'ECONNABORTED' ? 408 : 502
      const appError = handleHttpError({
        status,
        ...(url !== undefined && { url }),
        ...(method !== undefined && { method }),
        message: error.message
      })
      return Promise.reject(appError)
    }
    const appError = handleHttpError({
      status: error.response.status,
      ...(url !== undefined && { url }),
      ...(method !== undefined && { method }),
      payload: error.response.data,
      message: error.message
    })
    return Promise.reject(appError)
  }
)

export default apiAxios
