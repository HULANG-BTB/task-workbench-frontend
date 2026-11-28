<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowDown, Check, Expand, Fold, Switch } from '@element-plus/icons-vue'
import SideMenuItem from '@/components/SideMenuItem.vue'
import { useAuthStore } from '@/stores/auth'
import { locateMenu } from '@/utils/menu'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const collapsed = ref(false)
const switching = ref(false)
const menuRef = ref<{ open: (index: string) => void } | null>(null)

/** 侧边导航完全由后端菜单（/auth/menus）驱动，递归渲染任意层级 */
const navMenus = computed(() => auth.menus)
const located = computed(() => locateMenu(auth.menus, route.path))
const activeIndex = computed(() => located.value?.activeIndex ?? route.path)
const openKeys = computed(() => located.value?.openKeys ?? [])
const currentTitle = computed(() => (route.meta.title as string | undefined) ?? '工作台')

// 切换路由时展开其祖先目录，保证三级、四级菜单也能定位到当前页
watch(
  openKeys,
  (keys) => {
    if (collapsed.value || !keys.length) return
    nextTick(() => {
      keys.forEach((key) => {
        try {
          menuRef.value?.open(key)
        } catch {
          // 子菜单尚未注册时忽略，下次渲染会由 default-openeds 生效
        }
      })
    })
  },
  { immediate: true },
)

function handleSelect(index: string): void {
  if (!index.startsWith('/')) return
  if (index !== route.path) router.push(index)
}

async function handleTenantSwitch(tenantId: string): Promise<void> {
  const option = auth.tenantOptions.find((item) => item.tenant_id === tenantId)
  if (!option || option.is_current) return
  try {
    await ElMessageBox.confirm(
      `切换到「${option.tenant_name}（${option.tenant_code}）」后，当前会话令牌将失效，菜单和权限会重新加载。`,
      '切换租户',
      { type: 'warning', confirmButtonText: '切换', cancelButtonText: '取消' },
    )
  } catch {
    return
  }
  switching.value = true
  try {
    await auth.switchTenant(tenantId)
    ElMessage.success(`已切换至 ${option.tenant_name}`)
    await router.replace('/dashboard/index')
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '切换租户失败')
  } finally {
    switching.value = false
  }
}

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
        ref="menuRef"
        :default-active="activeIndex"
        :default-openeds="openKeys"
        :collapse="collapsed"
        :collapse-transition="false"
        class="nav-menu"
        @select="handleSelect"
      >
        <SideMenuItem v-for="item in navMenus" :key="item.id" :item="item" />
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
          <el-dropdown trigger="click" @command="handleTenantSwitch">
            <span class="tenant-switch" title="切换租户">
              <el-icon><Switch /></el-icon>
              <span class="mono">{{ auth.userInfo?.tenant_name || '—' }}</span>
              <el-icon><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item
                  v-for="item in auth.tenantOptions"
                  :key="item.tenant_id"
                  :command="item.tenant_id"
                  :disabled="item.is_current || switching"
                >
                  <span class="tenant-option">
                    <span>{{ item.tenant_name }}<em class="mono"> · {{ item.tenant_code }}</em></span>
                    <el-icon v-if="item.is_current"><Check /></el-icon>
                  </span>
                </el-dropdown-item>
                <el-dropdown-item v-if="auth.tenantOptions.length <= 1" disabled>
                  当前账号仅属于一个租户
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <span class="plan-tag" :class="auth.myPlan?.plan_status || 'active'">
            {{ auth.myPlan?.name || '套餐' }}
          </span>
          <span v-if="auth.myPlan?.plan_status && auth.myPlan.plan_status !== 'active'" class="plan-alert">
            套餐{{ auth.myPlan.plan_status === 'grace' ? '宽限期' : '已到期' }}
          </span>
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
.nav-menu {
  flex: 1;
  border: none;
  background: transparent;
  overflow-y: auto;
  overflow-x: hidden;
  --el-menu-bg-color: transparent;
  --el-menu-hover-bg-color: rgba(255, 255, 255, 0.06);
  --el-menu-text-color: #a8b5c4;
  --el-menu-active-color: #ffffff;
}
.nav-menu :deep(.el-menu-item),
.nav-menu :deep(.el-sub-menu__title) { color: #a8b5c4; }
.nav-menu :deep(.el-menu-item.is-active) {
  color: #fff;
  background: rgba(255, 255, 255, 0.1);
  border-left: 2px solid #c8422e;
}
.nav-menu :deep(.el-sub-menu.is-active > .el-sub-menu__title) { color: #fff; }
.nav-menu :deep(.el-menu--inline) { background: rgba(0, 0, 0, 0.14); }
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
.tenant-switch {
  display: flex; align-items: center; gap: 6px; cursor: pointer;
  font-size: 11px; color: var(--tw-ink-soft);
  border: 1px solid var(--tw-line); padding: 3px 8px;
}
.tenant-switch:hover { border-color: var(--tw-accent); color: var(--tw-accent); }
.tenant-option {
  display: flex; align-items: center; justify-content: space-between; gap: 16px;
  min-width: 180px;
}
.tenant-option em { font-style: normal; font-size: 11px; color: var(--tw-ink-soft); }
.scope-tag {
  font-size: 11px; color: var(--tw-accent);
  background: #eef3f8; padding: 3px 8px;
}
.plan-tag {
  font-size: 11px; color: var(--tw-ink-soft);
  border: 1px solid var(--tw-line); padding: 3px 8px;
}
.plan-tag.grace { color: #b8730a; border-color: #b8730a; }
.plan-tag.expired { color: #c8422e; border-color: #c8422e; }
.plan-alert {
  font-size: 11px; padding: 3px 8px;
  background: #fff4e2; color: #b8730a;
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
