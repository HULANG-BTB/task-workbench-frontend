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
