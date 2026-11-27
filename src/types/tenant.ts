export interface Tenant {
  id: string
  name: string
  code: string
  status: 'active' | 'disabled'
  description: string | null
  created_at: string
}

export interface TenantPayload {
  name: string
  code: string
  description?: string
}
