export interface TokenResponse {
  access_token: string
  token_type: string
  expires_in: number
  refresh_token: string
  scope: string
}

export interface UserInfo {
  sub: string
  tenant_id: string
  tenant_name: string | null
  username: string
  name: string
  roles: string[]
  permissions: string[]
  data_scope: string
}

export interface MenuNode {
  id: string
  tenant_id: string
  parent_id: string | null
  name: string
  type: 'directory' | 'menu' | 'button' | 'link'
  path: string | null
  component: string | null
  icon: string | null
  permission: string | null
  sort: number
  visible: boolean
  status: string
  children: MenuNode[]
}
