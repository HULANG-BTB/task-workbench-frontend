import { defineStore } from 'pinia'
import { authApi } from '@/api/auth'
import { tokenUtil } from '@/utils/token'
import type { MenuNode, UserInfo } from '@/types/auth'

interface AuthState {
  token: string
  refreshToken: string
  userInfo: UserInfo | null
  menus: MenuNode[]
}

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    token: tokenUtil.getAccess(),
    refreshToken: tokenUtil.getRefresh(),
    userInfo: null,
    menus: [],
  }),

  getters: {
    isLoggedIn: (state): boolean => Boolean(state.token),
    isPlatformAdmin: (state): boolean =>
      state.userInfo?.roles.includes('platform_admin') ?? false,
  },

  actions: {
    async login(username: string, password: string, tenantCode?: string): Promise<void> {
      const tokens = await authApi.login(username, password, tenantCode)
      tokenUtil.set(tokens.access_token, tokens.refresh_token)
      this.token = tokens.access_token
      this.refreshToken = tokens.refresh_token
      await this.loadProfile()
    },

    async loadProfile(): Promise<void> {
      this.userInfo = await authApi.userInfo()
      this.menus = await authApi.menus()
    },

    hasPermission(permission?: string): boolean {
      if (!permission) return true
      if (this.isPlatformAdmin) return true
      return this.userInfo?.permissions.includes(permission) ?? false
    },

    hasAnyPermission(...permissions: string[]): boolean {
      if (this.isPlatformAdmin) return true
      return permissions.some((p) => this.userInfo?.permissions.includes(p) ?? false)
    },

    async logout(): Promise<void> {
      try {
        await authApi.logout(this.token, this.refreshToken)
      } finally {
        tokenUtil.clear()
        this.token = ''
        this.refreshToken = ''
        this.userInfo = null
        this.menus = []
      }
    },

    clearLocal(): void {
      tokenUtil.clear()
      this.token = ''
      this.refreshToken = ''
      this.userInfo = null
      this.menus = []
    },
  },
})
