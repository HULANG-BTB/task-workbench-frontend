import type { MenuNode } from './auth'

export type MenuItem = MenuNode

export interface MenuPayload {
  name: string
  parent_id?: string | null
  type: 'directory' | 'menu' | 'button'
  path?: string
  component?: string | null
  icon?: string
  permission?: string
  sort?: number
  visible?: boolean
  status?: string
}

/** 后端接口反查出来的权限点（GET /menus/permissions） */
export interface PermissionOption {
  code: string
  group: string
  summary: string
  apis: string[]
  /** route：接口声明；menu：仅菜单里配置过 */
  source: 'route' | 'menu'
  used: boolean
}

export interface PermissionCatalog {
  items: PermissionOption[]
  stats: { route: number; menu_only: number; total: number }
}
