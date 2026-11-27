import { api } from './request'
import type { PageData } from '@/types/common'
import type { RoleItem, RoleOption, RolePayload, RoleQuery } from '@/types/role'

export const roleApi = {
  list: (params: RoleQuery): Promise<PageData<RoleItem>> =>
    api.get<PageData<RoleItem>>('/roles', params),

  options: (): Promise<RoleOption[]> => api.get<RoleOption[]>('/roles/options'),

  create: (data: RolePayload): Promise<RoleItem> => api.post<RoleItem>('/roles', data),

  update: (id: string, data: Partial<RolePayload>): Promise<RoleItem> =>
    api.put<RoleItem>(`/roles/${id}`, data),

  copy: (id: string, name: string, code: string): Promise<RoleItem> =>
    api.post<RoleItem>(`/roles/${id}/copy`, { name, code }),

  remove: (id: string): Promise<void> => api.delete<void>(`/roles/${id}`),
}
