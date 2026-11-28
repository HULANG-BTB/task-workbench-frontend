export interface Tenant {
  id: string
  name: string
  code: string
  status: 'active' | 'disabled'
  description: string | null
  plan_id: string | null
  plan_code: string | null
  plan_status: 'active' | 'grace' | 'expired'
  plan_expires_at: string | null
  created_at: string
}

export interface TenantPayload {
  name: string
  code: string
  description?: string
  plan_code?: string
}
