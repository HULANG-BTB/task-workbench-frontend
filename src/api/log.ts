import { api } from './request'
import type { PageData } from '@/types/common'
import type {
  AccessLogItem,
  AccessLogQuery,
  OperationLogItem,
  OperationLogQuery,
} from '@/types/log'

export const logApi = {
  /** 操作日志：谁做了什么、结果如何 */
  operations: (params: OperationLogQuery): Promise<PageData<OperationLogItem>> =>
    api.get<PageData<OperationLogItem>>('/logs/operations', params),

  /** 操作日志里出现过的模块，供筛选下拉使用 */
  operationModules: (): Promise<string[]> => api.get<string[]>('/logs/operations/modules'),

  /** 访问日志：请求级流水 */
  access: (params: AccessLogQuery): Promise<PageData<AccessLogItem>> =>
    api.get<PageData<AccessLogItem>>('/logs/access', params),
}
