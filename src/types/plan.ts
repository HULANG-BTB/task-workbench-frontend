/** 功能模板里的一个菜单节点，字段与后端 menu_reconcile._create_instance 对齐 */
export interface MenuTemplateNode {
  key: string
  name: string
  type: 'directory' | 'menu' | 'button' | 'link'
  path?: string
  component?: string | null
  url?: string | null
  icon?: string | null
  permission?: string | null
  sort?: number
  parent_key?: string | null
  children?: MenuTemplateNode[]
}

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

export interface FeatureItem {
  id: string
  code: string
  name: string
  category: string | null
  description: string | null
  default_menu: MenuTemplateNode[]
  permission_codes: string[]
  status: 'draft' | 'active' | 'disabled'
}

export interface FeatureOption {
  id: string
  code: string
  name: string
  category: string | null
}

export interface FeaturePayload {
  code?: string
  name: string
  category?: string
  description?: string
  default_menu?: MenuTemplateNode[]
  permission_codes?: string[]
}

export interface PlanItem {
  id: string
  code: string
  name: string
  status: 'active' | 'disabled'
  is_default: boolean
  sort: number
  max_users: number
  max_roles: number
  max_departments: number
  max_positions: number
  log_retention_days: number
  description: string | null
  feature_ids: string[]
}

export interface PlanPayload {
  code?: string
  name: string
  is_default?: boolean
  sort?: number
  max_users?: number
  max_roles?: number
  max_departments?: number
  max_positions?: number
  log_retention_days?: number
  description?: string
  feature_ids?: string[]
}

export interface SubscriptionItem {
  id: string
  tenant_id: string
  plan_id: string
  plan_code: string
  plan_name: string
  limits_snapshot: Record<string, number>
  features_snapshot: string[]
  start_at: string
  end_at: string | null
  status: string
  change_type: 'create' | 'upgrade' | 'downgrade' | 'renew'
  operator_id: string | null
  operator_name: string | null
  reason: string | null
}

export interface PlanFeatureItem {
  code: string
  name: string
  category: string | null
  status: string
  enabled: boolean
}

export interface MyPlan {
  code: string | null
  name: string | null
  plan_status: 'active' | 'grace' | 'expired'
  expires_at: string | null
  limits: Record<string, number>
  used: Record<string, number>
  features: PlanFeatureItem[]
  log_retention_days: number
}

export interface AvailableFeature {
  code: string
  name: string
  category: string | null
  default_menu: Array<Record<string, unknown>>
}

export interface RecyclableMenu {
  id: string
  name: string
  feature_code: string | null
  feature_node: string | null
  deleted_at: string
}
