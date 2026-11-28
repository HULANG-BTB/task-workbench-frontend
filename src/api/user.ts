import { api } from './request'
import type { PageData } from '@/types/common'
import type { UserItem, UserPayload, UserQuery } from '@/types/user'

export const userApi = {
  list: (params: UserQuery): Promise<PageData<UserItem>> =>
    api.get<PageData<UserItem>>('/users', params),

  get: (id: string): Promise<UserItem> => api.get<UserItem>(`/users/${id}`),

  create: (data: UserPayload): Promise<UserItem> => api.post<UserItem>('/users', data),

  update: (id: string, data: UserPayload): Promise<UserItem> =>
    api.put<UserItem>(`/users/${id}`, data),

  resetPassword: (id: string, password: string): Promise<void> =>
    api.post<void>(`/users/${id}/reset-password`, { password }),

  remove: (id: string): Promise<void> => api.delete<void>(`/users/${id}`),
}
