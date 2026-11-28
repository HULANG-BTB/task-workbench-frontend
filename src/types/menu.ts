import type { MenuNode } from './auth'

export interface MenuItem extends MenuNode {
  url?: string | null
  feature_code?: string | null
  feature_node?: string | null
  plan_state?: 'active' | 'suspended'
}

export interface MenuPayload {
  name: string
  parent_id?: string | null
  type: 'directory' | 'menu' | 'button' | 'link'
  path?: string
  component?: string | null
  url?: string | null
  icon?: string
  permission?: string
  sort?: number
  visible?: boolean
  status?: string
}

/** 后端从代码里的接口声明反查出来的权限点（GET /menus/permissions，不查库） */
export interface PermissionOption {
  code: string
  group: string
  summary: string
  apis: string[]
}

export interface PermissionCatalog {
  items: PermissionOption[]
  total: number
}
