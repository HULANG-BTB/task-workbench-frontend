import { api } from './request'
import type { MenuItem, MenuPayload } from '@/types/menu'

export const menuApi = {
  tree: (): Promise<MenuItem[]> => api.get<MenuItem[]>('/menus/tree'),

  list: (): Promise<MenuItem[]> => api.get<MenuItem[]>('/menus'),

  create: (data: MenuPayload): Promise<MenuItem> => api.post<MenuItem>('/menus', data),

  update: (id: string, data: Partial<MenuPayload>): Promise<MenuItem> =>
    api.put<MenuItem>(`/menus/${id}`, data),

  remove: (id: string): Promise<void> => api.delete<void>(`/menus/${id}`),
}
