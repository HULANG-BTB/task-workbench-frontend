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

  /** 登录后可切换的租户：凭当前令牌查询，不再要求密码。 */
  async myTenantOptions(): Promise<TenantOption[]> {
    const result = await api.get<{ items: TenantOption[] }>('/auth/tenant-options')
    return result.items
  },

  /** 切换租户需后端重新签发令牌：旧 access/refresh 令牌会被吊销。 */
  async switchTenant(
    tenantId: string,
    accessToken: string,
    refreshToken: string,
  ): Promise<TokenResponse> {
    return api.post<TokenResponse>('/auth/switch-tenant', {
      tenant_id: tenantId,
      access_token: accessToken,
      refresh_token: refreshToken,
    })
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
