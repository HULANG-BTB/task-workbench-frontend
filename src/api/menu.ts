import { api } from './request'
import type { MenuItem, MenuPayload, PermissionCatalog } from '@/types/menu'

export const menuApi = {
  tree: (): Promise<MenuItem[]> => api.get<MenuItem[]>('/menus/tree'),

  list: (): Promise<MenuItem[]> => api.get<MenuItem[]>('/menus'),

  /** 权限点清单：后端扫描所有接口的 require_permissions + 本租户菜单已配置 */
  permissions: (): Promise<PermissionCatalog> => api.get<PermissionCatalog>('/menus/permissions'),

  create: (data: MenuPayload): Promise<MenuItem> => api.post<MenuItem>('/menus', data),

  update: (id: string, data: Partial<MenuPayload>): Promise<MenuItem> =>
    api.put<MenuItem>(`/menus/${id}`, data),

  remove: (id: string): Promise<void> => api.delete<void>(`/menus/${id}`),
}
