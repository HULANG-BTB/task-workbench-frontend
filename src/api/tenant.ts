import { api } from './request'
import type { PageData, PageQuery } from '@/types/common'
import type { Tenant, TenantPayload } from '@/types/tenant'

export const tenantApi = {
  list: (params: PageQuery & { status?: string }): Promise<PageData<Tenant>> =>
    api.get<PageData<Tenant>>('/tenants', params),

  create: (data: TenantPayload): Promise<Tenant> => api.post<Tenant>('/tenants', data),

  update: (id: string, data: Partial<TenantPayload>): Promise<Tenant> =>
    api.put<Tenant>(`/tenants/${id}`, data),

  toggle: (id: string, status: 'active' | 'disabled'): Promise<Tenant> =>
    api.patch<Tenant>(`/tenants/${id}/status?status=${encodeURIComponent(status)}`),
}
