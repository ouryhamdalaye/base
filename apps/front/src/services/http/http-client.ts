import { handleHttpError } from '@/lib/errors'

import { buildAbsoluteApiUrl, buildApiPath } from './api-url'
import apiAxios from '@/lib/axios'
import type { AxiosRequestConfig } from 'axios'

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly payload: unknown
  ) {
    super(`HTTP ${status}`)
  }
}

async function parseBody(res: Response): Promise<unknown> {
  const contentType = res.headers.get('content-type') ?? ''
  if (contentType.includes('application/json')) {
    return res.json()
  }
  return res.text()
}

async function requestOnce<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { credentials: 'include', ...init })
  const payload = await parseBody(res)
  if (!res.ok) {
    throw new HttpError(res.status, payload)
  }
  return payload as T
}

function toAppError(error: HttpError, url: string, method?: string): never {
  throw handleHttpError({
    status: error.status,
    url,
    method: method ?? 'GET',
    payload: error.payload
  })
}

function resolveAxiosUrl(path: string): string {
  return buildAbsoluteApiUrl(path) ?? buildApiPath(path)
}

export async function requestApiJson<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const absoluteUrl = buildAbsoluteApiUrl(path)
  const relativeUrl = buildApiPath(path)
  const targetUrl = absoluteUrl ?? relativeUrl
  const method = init?.method ?? 'GET'
  try {
    return await requestOnce<T>(targetUrl, init)
  } catch (error) {
    if (!(error instanceof HttpError)) throw error
    toAppError(error, targetUrl, method)
  }
}

export async function getApiJson<T>(
  path: string,
  config?: AxiosRequestConfig
): Promise<T> {
  const response = await apiAxios.get<T>(resolveAxiosUrl(path), config)
  return response.data
}

export async function postApiJson<T, B = unknown>(
  path: string,
  body: B
): Promise<T> {
  const response = await apiAxios.post<T>(resolveAxiosUrl(path), body)
  return response.data
}

export async function patchApiJson<T, B = unknown>(
  path: string,
  body: B
): Promise<T> {
  const response = await apiAxios.patch<T>(resolveAxiosUrl(path), body)
  return response.data
}

export async function deleteApiJson<T>(path: string): Promise<T> {
  const response = await apiAxios.delete<T>(resolveAxiosUrl(path))
  return response.data
}
