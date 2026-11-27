<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import {
  ArrowDown, Connection, DataBoard, Expand, Fold, Key, Menu as MenuIcon,
  OfficeBuilding, Postcard, User,
} from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const collapsed = ref(false)

const navItems = [
  { path: '/dashboard', title: '工作台', icon: DataBoard, permission: 'dashboard:view' },
  { path: '/platform/tenant', title: '租户管理', icon: OfficeBuilding, permission: 'platform:tenant:list' },
  { path: '/system/user', title: '用户管理', icon: User, permission: 'system:user:list' },
  { path: '/system/role', title: '角色管理', icon: Key, permission: 'system:role:list' },
  { path: '/system/menu', title: '菜单管理', icon: MenuIcon, permission: 'system:menu:list' },
  { path: '/system/dept', title: '部门管理', icon: Connection, permission: 'system:dept:list' },
  { path: '/system/position', title: '岗位管理', icon: Postcard, permission: 'system:position:list' },
]

const visibleNav = computed(() => navItems.filter((item) => auth.hasPermission(item.permission)))
const currentTitle = computed(() => (route.meta.title as string | undefined) ?? '工作台')

async function handleLogout(): Promise<void> {
  try {
    await ElMessageBox.confirm('确定退出登录吗？当前会话令牌将被吊销。', '退出登录', {
      type: 'warning',
      confirmButtonText: '退出',
      cancelButtonText: '取消',
    })
  } catch {
    return
  }
  await auth.logout()
  await router.push('/login')
}
</script>

<template>
  <el-container class="layout">
    <el-aside :width="collapsed ? '64px' : '216px'" class="aside">
      <div class="brand">
        <span class="brand-mark">TW</span>
        <span v-if="!collapsed" class="brand-text">任务工作台</span>
      </div>
      <el-menu
        :default-active="route.path"
        :collapse="collapsed"
        :collapse-transition="false"
        router
        class="nav-menu"
      >
        <el-menu-item v-for="item in visibleNav" :key="item.path" :index="item.path">
          <el-icon><component :is="item.icon" /></el-icon>
          <template #title>{{ item.title }}</template>
        </el-menu-item>
      </el-menu>
      <div v-if="!collapsed" class="aside-foot mono">v1.0.0 · SYSTEM FRAMEWORK</div>
    </el-aside>

    <el-container>
      <el-header class="header">
        <div class="header-left">
          <el-button text class="collapse-btn" @click="collapsed = !collapsed">
            <el-icon><component :is="collapsed ? Expand : Fold" /></el-icon>
          </el-button>
          <span class="crumb">{{ currentTitle }}</span>
        </div>
        <div class="header-right">
          <span class="tenant-tag mono">{{ auth.userInfo?.tenant_name || '—' }}</span>
          <span class="scope-tag">{{ auth.userInfo?.data_scope || 'self' }}</span>
          <el-dropdown>
            <span class="user-trigger">
              {{ auth.userInfo?.name || '用户' }}
              <el-icon><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item disabled>
                  {{ auth.userInfo?.username || '-' }}
                </el-dropdown-item>
                <el-dropdown-item disabled>
                  {{ (auth.userInfo?.roles || []).join(' / ') }}
                </el-dropdown-item>
                <el-dropdown-item divided @click="handleLogout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>
      <el-main class="main">
        <div class="main-inner">
          <router-view />
        </div>
      </el-main>
    </el-container>
  </el-container>
</template>

<style scoped>
.layout { height: 100%; }
.aside {
  background: #1e2a3a;
  border-right: 1px solid #1e2a3a;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.brand {
  height: 60px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 18px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.09);
  flex-shrink: 0;
}
.brand-mark {
  width: 28px; height: 28px;
  display: grid; place-items: center;
  background: #c8422e;
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.02em;
}
.brand-text { color: #f3f6f9; font-size: 15px; font-weight: 600; letter-spacing: 0.04em; }
.nav-menu { flex: 1; border: none; background: transparent; }
.nav-menu :deep(.el-menu-item) { color: #a8b5c4; }
.nav-menu :deep(.el-menu-item.is-active) { color: #fff; background: rgba(255, 255, 255, 0.08); }
.aside-foot { padding: 14px 18px; color: #63748a; font-size: 10px; }
.header {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #fff;
  border-bottom: 1px solid var(--tw-line);
  padding: 0 22px;
}
.header-left, .header-right { display: flex; align-items: center; gap: 12px; }
.collapse-btn { color: var(--tw-ink); }
.crumb { font-size: 14px; font-weight: 600; }
.tenant-tag {
  font-size: 11px; color: var(--tw-ink-soft);
  border: 1px solid var(--tw-line); padding: 3px 8px;
}
.scope-tag {
  font-size: 11px; color: var(--tw-accent);
  background: #eef3f8; padding: 3px 8px;
}
.user-trigger { display: flex; align-items: center; gap: 6px; cursor: pointer; font-size: 13px; }
.main {
  padding: 16px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.main-inner {
  display: flex;
  flex: 1;
  min-height: 0;
  min-width: 0;
  flex-direction: column;
}
</style>
