export interface DeptItem {
  id: string
  tenant_id: string
  parent_id: string | null
  name: string
  leader_id: string | null
  leader_name: string | null
  sort: number
  status: string
  user_count: number
  position_count: number
  created_at: string
  children?: DeptItem[]
}

export interface DeptPayload {
  name: string
  parent_id?: string | null
  leader_id?: string | null
  sort?: number
  status?: string
}

export interface DeptOption {
  id: string
  name: string
  parent_id: string | null
}

export interface PositionItem {
  id: string
  tenant_id: string
  dept_id: string | null
  name: string
  code: string | null
  dept_name: string | null
  sort: number
  status: string
  user_count: number
  created_at: string
}

export interface PositionPayload {
  name: string
  dept_id?: string | null
  code?: string | null
  sort?: number
  status?: string
}

export interface PositionOption {
  id: string
  name: string
  code: string | null
  dept_id: string | null
}
