import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { ElMessage } from 'element-plus'
import { tokenUtil } from '@/utils/token'

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
}

const http = axios.create({
  baseURL: '/api/v1',
  timeout: 15000,
})

http.interceptors.request.use((config) => {
  const token = tokenUtil.getAccess()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

let refreshPromise: Promise<string> | null = null

function refreshAccessToken(): Promise<string> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const refreshToken = tokenUtil.getRefresh()
      if (!refreshToken) throw new Error('no refresh token')
      const body = new URLSearchParams({
        grant_type: 'refresh_token',
        client_id: 'web',
        refresh_token: refreshToken,
      })
      const { data } = await axios.post<{
        access_token: string
        refresh_token: string
      }>('/api/v1/oauth/token', body, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      })
      tokenUtil.set(data.access_token, data.refresh_token)
      return data.access_token
    })().finally(() => {
      refreshPromise = null
    })
  }
  return refreshPromise
}

http.interceptors.response.use(
  (response) => {
    const payload: unknown = response.data
    if (payload && typeof payload === 'object' && 'code' in payload) {
      const envelope = payload as { code: number; message?: string; data?: unknown }
      if (envelope.code === 0) return envelope.data as never
      return Promise.reject(new Error(envelope.message ?? '请求失败'))
    }
    return payload as never
  },
  async (error: AxiosError) => {
    const config = error.config as RetryableConfig | undefined
    const status = error.response?.status

    if (status === 401 && config && !config._retry && tokenUtil.getRefresh()) {
      config._retry = true
      try {
        const token = await refreshAccessToken()
        config.headers.Authorization = `Bearer ${token}`
        return await http.request(config)
      } catch {
        tokenUtil.clear()
        if (window.location.pathname !== '/login') {
          window.location.href = '/login'
        }
      }
    }

    if (status === 403) ElMessage.error('无权限访问')
    else if (status !== undefined && status >= 500) ElMessage.error('服务异常，请稍后重试')
    return Promise.reject(error)
  },
)

/** 业务接口统一走这里：响应拦截器已解开统一信封。 */
export const api = {
  get<T>(url: string, params?: unknown): Promise<T> {
    return http.get(url, { params }) as unknown as Promise<T>
  },
  post<T>(url: string, data?: unknown): Promise<T> {
    return http.post(url, data) as unknown as Promise<T>
  },
  put<T>(url: string, data?: unknown): Promise<T> {
    return http.put(url, data) as unknown as Promise<T>
  },
  patch<T>(url: string, data?: unknown): Promise<T> {
    return http.patch(url, data) as unknown as Promise<T>
  },
  delete<T>(url: string): Promise<T> {
    return http.delete(url) as unknown as Promise<T>
  },
}
