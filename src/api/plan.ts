import { api } from './request'
import type {
  AvailableFeature, FeatureItem, FeatureOption, FeaturePayload, MyPlan,
  PermissionCatalog, PlanItem, PlanPayload, RecyclableMenu, SubscriptionItem,
} from '@/types/plan'

export const planApi = {
  // ---- 平台侧套餐 ----
  listPlans: (params?: { keyword?: string; status?: string }): Promise<{
    items: PlanItem[]; total: number
  }> => api.get<{ items: PlanItem[]; total: number }>('/plans', params),

  getPlan: (id: string): Promise<PlanItem> => api.get<PlanItem>(`/plans/${id}`),

  createPlan: (data: PlanPayload): Promise<PlanItem> => api.post<PlanItem>('/plans', data),

  updatePlan: (id: string, data: PlanPayload): Promise<PlanItem> =>
    api.put<PlanItem>(`/plans/${id}`, data),

  togglePlan: (id: string, status: 'active' | 'disabled'): Promise<PlanItem> =>
    api.patch<PlanItem>(`/plans/${id}/status?status=${encodeURIComponent(status)}`),

  // ---- 平台侧功能 ----
  listFeatures: (params?: { keyword?: string; status?: string }): Promise<{
    items: FeatureItem[]; total: number
  }> => api.get<{ items: FeatureItem[]; total: number }>('/features', params),

  featureOptions: (): Promise<{ items: FeatureOption[] }> =>
    api.get<{ items: FeatureOption[] }>('/features/options'),

  permissionOptions: (): Promise<PermissionCatalog> =>
    api.get<PermissionCatalog>('/features/permission-options'),

  createFeature: (data: FeaturePayload): Promise<FeatureItem> =>
    api.post<FeatureItem>('/features', data),

  updateFeature: (id: string, data: FeaturePayload): Promise<FeatureItem> =>
    api.put<FeatureItem>(`/features/${id}`, data),

  publishFeature: (id: string, status: FeatureItem['status']): Promise<FeatureItem> =>
    api.patch<FeatureItem>(`/features/${id}/status?status=${encodeURIComponent(status)}`),

  // ---- 订阅 ----
  changePlan: (tenantId: string, planId: string, reason?: string): Promise<unknown> =>
    api.post(`/tenants/${tenantId}/subscription`, { plan_id: planId, reason }),

  subscriptions: (tenantId: string): Promise<{ items: SubscriptionItem[]; total: number }> =>
    api.get<{ items: SubscriptionItem[]; total: number }>(`/tenants/${tenantId}/subscriptions`),

  // ---- 租户侧 ----
  myPlan: (): Promise<MyPlan> => api.get<MyPlan>('/auth/plan'),

  availableFeatures: (): Promise<{ items: AvailableFeature[] }> =>
    api.get<{ items: AvailableFeature[] }>('/menus/available-features'),

  createFromFeature: (featureCode: string): Promise<{ message: string }> =>
    api.post<{ message: string }>('/menus/from-feature', { feature_code: featureCode }),

  recyclableMenus: (): Promise<{ items: RecyclableMenu[] }> =>
    api.get<{ items: RecyclableMenu[] }>('/menus/recyclable'),

  restoreMenu: (id: string): Promise<{ message: string }> =>
    api.post<{ message: string }>(`/menus/${id}/restore`),
}
