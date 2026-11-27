import { api } from './request'
import type {
  DeptItem, DeptOption, DeptPayload,
  PositionItem, PositionOption, PositionPayload,
} from '@/types/org'

export const deptApi = {
  tree: (): Promise<DeptItem[]> => api.get<DeptItem[]>('/departments/tree'),

  options: (): Promise<DeptOption[]> => api.get<DeptOption[]>('/departments/options'),

  create: (data: DeptPayload): Promise<DeptItem> => api.post<DeptItem>('/departments', data),

  update: (id: string, data: Partial<DeptPayload>): Promise<DeptItem> =>
    api.put<DeptItem>(`/departments/${id}`, data),

  remove: (id: string): Promise<void> => api.delete<void>(`/departments/${id}`),
}

export const positionApi = {
  list: (keyword?: string, deptId?: string): Promise<PositionItem[]> =>
    api.get<PositionItem[]>('/positions', {
      ...(keyword ? { keyword } : {}),
      ...(deptId ? { dept_id: deptId } : {}),
    }),

  options: (deptId?: string): Promise<PositionOption[]> =>
    api.get<PositionOption[]>('/positions/options', deptId ? { dept_id: deptId } : undefined),

  create: (data: PositionPayload): Promise<PositionItem> =>
    api.post<PositionItem>('/positions', data),

  update: (id: string, data: Partial<PositionPayload>): Promise<PositionItem> =>
    api.put<PositionItem>(`/positions/${id}`, data),

  remove: (id: string): Promise<void> => api.delete<void>(`/positions/${id}`),
}
