import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'

import type {
  AuthResponse,
  DashboardHistory,
  DashboardSummary,
  LoadPalletPayload,
  Pallet,
  ShuttleStatus,
  User,
  WarehouseLocation,
  WarehouseMapData,
} from '../types'

const TOKEN_KEY = 'wms_access_token'
const REFRESH_KEY = 'wms_refresh_token'
const USER_KEY = 'wms_user'

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
).replace(/\/$/, '')

type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean }

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
})

export function getStoredAccessToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function getStoredRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_KEY)
}

export function getStoredUser(): User | null {
  const raw = localStorage.getItem(USER_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as User
  } catch {
    return null
  }
}

export function persistSession(access: string, refresh: string, user: User): void {
  localStorage.setItem(TOKEN_KEY, access)
  localStorage.setItem(REFRESH_KEY, refresh)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(REFRESH_KEY)
  localStorage.removeItem(USER_KEY)
}

api.interceptors.request.use((config) => {
  const token = getStoredAccessToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

let refreshPromise: Promise<string> | null = null

async function refreshAccessToken(): Promise<string> {
  const refresh = getStoredRefreshToken()
  if (!refresh) {
    throw new Error('No refresh token')
  }
  const response = await axios.post<{ access: string }>(`${API_BASE_URL}/api/auth/refresh/`, {
    refresh,
  })
  const access = response.data.access
  localStorage.setItem(TOKEN_KEY, access)
  return access
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetryConfig | undefined
    const status = error.response?.status
    const url = original?.url ?? ''
    const isAuthRoute = url.includes('/api/auth/login/') || url.includes('/api/auth/refresh/')

    if (status === 401 && original && !original._retry && !isAuthRoute) {
      original._retry = true
      try {
        if (!refreshPromise) {
          refreshPromise = refreshAccessToken().finally(() => {
            refreshPromise = null
          })
        }
        const access = await refreshPromise
        original.headers.Authorization = `Bearer ${access}`
        return api(original)
      } catch (refreshError) {
        clearSession()
        if (window.location.pathname !== '/login') {
          window.location.assign('/login')
        }
        return Promise.reject(refreshError)
      }
    }
    return Promise.reject(error)
  },
)

export const authApi = {
  login: (username: string, password: string) =>
    api.post<AuthResponse>('/api/auth/login/', { username, password }),
}

export const warehouseApi = {
  getMap: () => api.get<WarehouseMapData>('/api/warehouse/map/'),
  getLocation: (locationCode: string) =>
    api.get<WarehouseLocation>(`/api/warehouse/locations/${locationCode}/`),
  getPallets: () => api.get<Pallet[]>('/api/pallets/'),
  loadPallet: (payload: LoadPalletPayload) => api.post<Pallet>('/api/pallets/load/', payload),
  unloadPallet: (locationCode: string) =>
    api.post<Pallet>('/api/pallets/unload/', { location_code: locationCode }),
  getShuttle: () => api.get<ShuttleStatus>('/api/shuttle/'),
  getDashboardSummary: () => api.get<DashboardSummary>('/api/dashboard/summary/'),
  getDashboardHistory: () => api.get<DashboardHistory>('/api/dashboard/history/'),
}

export const usersApi = {
  list: () => api.get<User[]>('/api/users/'),
  create: (payload: { username: string; password: string; role: 'AUDITOR' | 'TECHNICIAN' }) =>
    api.post<User>('/api/users/', payload),
  update: (id: number, payload: Partial<Pick<User, 'role' | 'is_active'>> & { password?: string }) =>
    api.patch<User>(`/api/users/${id}/`, payload),
  deactivate: (id: number) => api.delete(`/api/users/${id}/`),
}
