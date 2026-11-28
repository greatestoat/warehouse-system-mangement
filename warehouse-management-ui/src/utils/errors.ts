import axios from 'axios'

import type { ApiErrorBody } from '../types'

export function getApiErrorMessage(error: unknown, fallback = 'Request failed.'): string {
  if (!axios.isAxiosError(error)) {
    return error instanceof Error ? error.message : fallback
  }
  const data = error.response?.data as ApiErrorBody | undefined
  if (!data) {
    return error.message || fallback
  }
  if (typeof data.detail === 'string') {
    return data.detail
  }
  if (Array.isArray(data.detail) && data.detail.length > 0) {
    return String(data.detail[0])
  }
  if (data.errors) {
    const first = Object.values(data.errors)[0]
    if (Array.isArray(first) && first[0]) {
      return String(first[0])
    }
    if (typeof first === 'string') {
      return first
    }
  }
  return fallback
}

export function getFieldErrors(error: unknown): Record<string, string> {
  if (!axios.isAxiosError(error)) {
    return {}
  }
  const data = error.response?.data as ApiErrorBody | undefined
  const source = data?.errors ?? (data as Record<string, unknown> | undefined)
  if (!source || typeof source !== 'object') {
    return {}
  }
  const result: Record<string, string> = {}
  for (const [key, value] of Object.entries(source)) {
    if (key === 'detail' || key === 'errors') continue
    if (Array.isArray(value) && value[0]) {
      result[key] = String(value[0])
    } else if (typeof value === 'string') {
      result[key] = value
    }
  }
  return result
}
