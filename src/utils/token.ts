const ACCESS_KEY = 'tw_access_token'
const REFRESH_KEY = 'tw_refresh_token'

export const tokenUtil = {
  getAccess(): string {
    return localStorage.getItem(ACCESS_KEY) ?? ''
  },
  getRefresh(): string {
    return localStorage.getItem(REFRESH_KEY) ?? ''
  },
  set(access: string, refresh?: string): void {
    localStorage.setItem(ACCESS_KEY, access)
    if (refresh !== undefined) localStorage.setItem(REFRESH_KEY, refresh)
  },
  clear(): void {
    localStorage.removeItem(ACCESS_KEY)
    localStorage.removeItem(REFRESH_KEY)
  },
}
