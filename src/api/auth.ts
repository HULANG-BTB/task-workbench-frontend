import axios from 'axios'
import { api } from './request'
import type { MenuNode, TokenResponse, UserInfo } from '@/types/auth'
import type { TenantOption } from '@/types/user'
import type { UserItem } from '@/types/user'

export const authApi = {
  async login(username: string, password: string, tenantCode?: string): Promise<TokenResponse> {
    const body = new URLSearchParams({
      grant_type: 'password',
      client_id: 'web',
      username,
      password,
    })
    if (tenantCode) body.set('tenant_code', tenantCode)
    const { data } = await axios.post<TokenResponse>('/api/v1/oauth/token', body, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    })
    return data
  },

  async tenantOptions(username: string, password: string): Promise<TenantOption[]> {
    const result = await api.post<{ items: TenantOption[] }>('/auth/tenant-options', {
      username, password, client_id: 'web',
    })
    return result.items
  },

  userInfo: (): Promise<UserInfo> => api.get<UserInfo>('/oauth/userinfo'),
  menus: (): Promise<MenuNode[]> => api.get<MenuNode[]>('/auth/menus'),
  me: (): Promise<UserItem> => api.get<UserItem>('/auth/me'),

  async logout(accessToken: string, refreshToken: string): Promise<void> {
    await api.post<void>('/auth/logout', {
      access_token: accessToken,
      refresh_token: refreshToken,
    })
  },
}
