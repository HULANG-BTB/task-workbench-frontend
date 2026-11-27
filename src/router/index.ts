import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { resetMenuRoutes, syncMenuRoutes } from './dynamic'

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/login/index.vue'),
    meta: { public: true, title: '登录' },
  },
  {
    path: '/',
    name: 'Layout',
    component: () => import('@/layouts/BasicLayout.vue'),
    redirect: '/dashboard/index',
    children: [
      {
        path: 'dashboard',
        redirect: '/dashboard/index',
      },
      {
        path: 'dashboard/index',
        name: 'Dashboard',
        component: () => import('@/views/dashboard/index.vue'),
        meta: { title: '概览', permission: 'dashboard:view' },
      },
      {
        path: 'system/user',
        name: 'UserManage',
        component: () => import('@/views/user/index.vue'),
        meta: { title: '用户管理', permission: 'system:user:list' },
      },
      {
        path: 'system/role',
        name: 'RoleManage',
        component: () => import('@/views/role/index.vue'),
        meta: { title: '角色管理', permission: 'system:role:list' },
      },
      {
        path: 'system/menu',
        name: 'MenuManage',
        component: () => import('@/views/menu/index.vue'),
        meta: { title: '菜单管理', permission: 'system:menu:list' },
      },
      {
        path: 'system/dept',
        name: 'DeptManage',
        component: () => import('@/views/dept/index.vue'),
        meta: { title: '部门管理', permission: 'system:dept:list' },
      },
      {
        path: 'system/position',
        name: 'PositionManage',
        component: () => import('@/views/position/index.vue'),
        meta: { title: '岗位管理', permission: 'system:position:list' },
      },
      {
        path: 'platform/tenant',
        name: 'TenantManage',
        component: () => import('@/views/tenant/index.vue'),
        meta: { title: '租户管理', permission: 'platform:tenant:list' },
      },
    ],
  },
  {
    path: '/403',
    name: 'Forbidden',
    component: () => import('@/views/error/403.vue'),
    meta: { public: true, title: '无权限' },
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/dashboard/index',
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()

  if (to.meta.public) {
    if (to.path === '/login' && auth.isLoggedIn) return { path: '/dashboard' }
    return true
  }

  if (!auth.isLoggedIn) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }

  if (!auth.userInfo) {
    resetMenuRoutes()
    try {
      await auth.loadProfile()
    } catch {
      auth.clearLocal()
      resetMenuRoutes()
      return { path: '/login', query: { redirect: to.fullPath } }
    }
  }

  // 侧边菜单与路由都由后端菜单驱动：菜单变化时重建动态路由
  const added = syncMenuRoutes(router, auth.menus)
  const hitFallback = to.matched.some((record) => record.path === '/:pathMatch(.*)*')
  if (hitFallback && added > 0) {
    // 当前导航命中了兜底路由，注册后重新解析一次
    return { path: to.fullPath, replace: true }
  }

  const permission = to.meta.permission as string | undefined
  if (permission && !auth.hasPermission(permission)) {
    return { path: '/403' }
  }

  return true
})

export default router
