import type { PageQuery } from './common'

export interface RoleItem {
  id: string
  tenant_id: string
  name: string
  code: string
  data_scope: 'self' | 'team' | 'dept' | 'tenant'
  description: string | null
  is_builtin: boolean
  status: 'active' | 'disabled'
  menu_ids: string[]
  created_at: string
}

export interface RolePayload {
  name: string
  code: string
  data_scope: string
  description?: string
  menu_ids: string[]
}

export interface RoleOption {
  id: string
  name: string
  code: string
  data_scope: string
  is_builtin: boolean
}

export interface RoleQuery extends PageQuery {
  status?: string
}
