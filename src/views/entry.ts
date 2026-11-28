/**
 * 功能页面组件登记表。
 *
 * 菜单的 `component` 字段只认这里登记的 key：
 * - 动态路由通过 `resolveView` 找到对应页面组件，找不到则落到占位页；
 * - 菜单管理页的「前端组件」下拉框直接读取 `viewGroups`，避免手填字符串拼错。
 *
 * 新增页面时在 `viewEntries` 里补一行，key 与菜单 component 保持一致。
 */

export interface ViewEntry {
  /** 菜单 component 字段的值，如 system/user */
  key: string
  /** 下拉框与表格中展示的名称 */
  label: string
  /** 下拉框分组名，与侧边导航的一级目录保持一致 */
  group: string
  /** 页面组件（懒加载） */
  loader: () => Promise<unknown>
}

export interface ViewGroup {
  label: string
  entries: ViewEntry[]
}

export const viewEntries: ViewEntry[] = [
  {
    key: 'dashboard/index',
    label: '概览',
    group: '工作台',
    loader: () => import('./dashboard/index.vue'),
  },
  {
    key: 'system/user',
    label: '用户管理',
    group: '系统管理',
    loader: () => import('./user/index.vue'),
  },
  {
    key: 'system/role',
    label: '角色管理',
    group: '系统管理',
    loader: () => import('./role/index.vue'),
  },
  {
    key: 'system/menu',
    label: '菜单管理',
    group: '系统管理',
    loader: () => import('./menu/index.vue'),
  },
  {
    key: 'system/dept',
    label: '部门管理',
    group: '系统管理',
    loader: () => import('./dept/index.vue'),
  },
  {
    key: 'system/position',
    label: '岗位管理',
    group: '系统管理',
    loader: () => import('./position/index.vue'),
  },
  {
    key: 'system/operation-log',
    label: '操作日志',
    group: '系统管理',
    loader: () => import('./operation-log/index.vue'),
  },
  {
    key: 'system/access-log',
    label: '访问日志',
    group: '系统管理',
    loader: () => import('./access-log/index.vue'),
  },
  {
    key: 'system/my-plan',
    label: '我的套餐',
    group: '系统管理',
    loader: () => import('./my-plan/index.vue'),
  },
  {
    key: 'platform/tenant',
    label: '租户管理',
    group: '平台管理',
    loader: () => import('./tenant/index.vue'),
  },
  {
    key: 'platform/plan',
    label: '套餐管理',
    group: '平台管理',
    loader: () => import('./platform-plan/index.vue'),
  },
  {
    key: 'platform/feature',
    label: '功能管理',
    group: '平台管理',
    loader: () => import('./platform-feature/index.vue'),
  },
]

const entryMap = new Map(viewEntries.map((entry) => [entry.key, entry]))

/** 按 group 归并，供下拉框分组渲染 */
export const viewGroups: ViewGroup[] = viewEntries.reduce<ViewGroup[]>((groups, entry) => {
  const group = groups.find((item) => item.label === entry.group)
  if (group) {
    group.entries.push(entry)
  } else {
    groups.push({ label: entry.group, entries: [entry] })
  }
  return groups
}, [])

/** 菜单 component → 页面组件，未登记返回 null */
export function resolveView(key?: string | null): (() => Promise<unknown>) | null {
  if (!key) return null
  return entryMap.get(key.trim())?.loader ?? null
}

/** 是否已在登记表内 */
export function isRegisteredView(key?: string | null): boolean {
  if (!key) return false
  return entryMap.has(key.trim())
}

/** 登记表里的中文名，未登记返回 null */
export function viewLabel(key?: string | null): string | null {
  if (!key) return null
  return entryMap.get(key.trim())?.label ?? null
}
