import type { PageQuery } from './common'

export interface TenantOption {
  tenant_id: string
  tenant_code: string
  tenant_name: string
  is_current?: boolean
}

export interface UserItem {
  id: string
  user_id: string
  tenant_id: string
  username: string
  real_name: string
  phone: string | null
  email: string | null
  status: 'active' | 'disabled'
  dept_id: string | null
  position_id: string | null
  dept_name: string | null
  position_name: string | null
  role_ids: string[]
  role_names: string[]
  data_scope: string
  last_login_at: string | null
  created_at: string
}

export interface UserPayload {
  username?: string
  password?: string
  real_name?: string
  phone?: string
  email?: string
  status?: 'active' | 'disabled'
  dept_id?: string | null
  position_id?: string | null
  role_ids?: string[]
}

export interface UserQuery extends PageQuery {
  status?: string
  dept_id?: string
}
