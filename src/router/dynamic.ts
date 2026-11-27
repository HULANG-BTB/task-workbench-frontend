import type { Router, RouteRecordRaw } from 'vue-router'
import type { MenuNode } from '@/types/auth'
import { isNavHidden, resolveMenuPath } from '@/utils/menu'

/** 后端菜单的 component 字段与 views 目录一一对应，如 system/user → views/system/user.vue */
const viewModules = import.meta.glob('../views/**/*.vue')
const placeholderView = () => import('@/views/error/placeholder.vue')

const removeHandles = new Map<string, () => void>()
let currentFingerprint = ''

function resolveView(component?: string | null) {
  if (!component) return null
  const key = component.trim().replace(/^\/+/, '').replace(/\.vue$/, '')
  if (!key) return null
  return viewModules[`../views/${key}.vue`] ?? viewModules[`../views/${key}/index.vue`] ?? null
}

/** 静态路由已覆盖的路径不再动态注册，避免覆盖已有页面。 */
function hasStaticRoute(router: Router, path: string): boolean {
  const resolved = router.resolve(path)
  if (!resolved.matched.length) return false
  return !resolved.matched.some((record) => record.path === '/:pathMatch(.*)*')
}

function fingerprint(menus: MenuNode[]): string {
  const items: string[] = []
  const walk = (nodes: MenuNode[], parentPath: string): void => {
    for (const node of nodes) {
      if (isNavHidden(node)) continue
      const fullPath = resolveMenuPath(node, parentPath)
      items.push(`${node.id}|${node.type}|${fullPath}|${node.component ?? ''}|${node.name}`)
      walk(node.children ?? [], fullPath)
    }
  }
  walk(menus, '')
  return items.join(';')
}

function clearMenuRoutes(): void {
  for (const remove of removeHandles.values()) remove()
  removeHandles.clear()
}

function register(router: Router, menus: MenuNode[]): number {
  let added = 0
  const walk = (nodes: MenuNode[], parentPath: string): void => {
    for (const node of nodes) {
      if (isNavHidden(node)) continue
      const fullPath = resolveMenuPath(node, parentPath)
      const children = (node.children ?? []).filter((child) => !isNavHidden(child))

      if (node.type === 'menu' && fullPath) {
        const name = `menu-${node.id}`
        if (!removeHandles.has(name) && !hasStaticRoute(router, fullPath)) {
          const record: RouteRecordRaw = {
            path: fullPath.replace(/^\/+/, ''),
            name,
            component: resolveView(node.component) ?? placeholderView,
            meta: {
              title: node.name,
              permission: node.permission ?? undefined,
              dynamic: true,
            },
          }
          removeHandles.set(name, router.addRoute('Layout', record))
          added += 1
        }
      }

      if (children.length) walk(children, fullPath)
    }
  }
  walk(menus, '')
  return added
}

/**
 * 按后端菜单同步动态路由（幂等）：菜单未变化时直接返回，变化时整体重建。
 * 返回新增的路由数量，调用方据此决定是否需要重新导航。
 */
export function syncMenuRoutes(router: Router, menus: MenuNode[]): number {
  const next = fingerprint(menus)
  if (next === currentFingerprint) return 0
  clearMenuRoutes()
  currentFingerprint = next
  return register(router, menus)
}

/** 退出登录或权限上下文失效时清空动态路由。 */
export function resetMenuRoutes(): void {
  clearMenuRoutes()
  currentFingerprint = ''
}
