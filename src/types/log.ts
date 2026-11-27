import type { PageQuery } from './common'

export interface OperationLogItem {
  id: string
  actor_name: string | null
  module: string | null
  action: string | null
  method: string | null
  path: string | null
  target_type: string | null
  target_id: string | null
  status: string
  status_code: number | null
  error_message: string | null
  before_state: string | null
  after_state: string | null
  ip: string | null
  user_agent: string | null
  duration_ms: number | null
  created_at: string
}

export interface AccessLogItem {
  id: string
  username: string | null
  method: string | null
  path: string | null
  summary: string | null
  status_code: number | null
  duration_ms: number | null
  ip: string | null
  user_agent: string | null
  created_at: string
}

export interface OperationLogQuery extends PageQuery {
  module?: string
  status?: string
  method?: string
  start_time?: string
  end_time?: string
}

export interface AccessLogQuery extends PageQuery {
  method?: string
  status?: string
  start_time?: string
  end_time?: string
}
