<script setup lang="ts">
import { useRouter } from 'vue-router'
import PagePanel from '@/components/PagePanel.vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

const metrics = [
  { label: '待确认任务', value: '—', note: '任务模块接入后启用' },
  { label: '进行中任务', value: '—', note: '任务模块接入后启用' },
  { label: '逾期任务', value: '—', note: '任务模块接入后启用' },
  { label: '周报提交率', value: '—', note: '周报模块接入后启用' },
]

const shortcuts = [
  { title: '用户管理', desc: '账号、角色绑定与启停用', path: '/system/user', permission: 'system:user:list' },
  { title: '角色管理', desc: '功能权限与数据范围配置', path: '/system/role', permission: 'system:role:list' },
  { title: '菜单管理', desc: '菜单层级与按钮权限点', path: '/system/menu', permission: 'system:menu:list' },
  { title: '租户管理', desc: '租户开通、停用与启用', path: '/platform/tenant', permission: 'platform:tenant:list' },
]
</script>

<template>
  <div class="page">
    <PagePanel>
      <div class="dashboard-body">
        <div class="identity-strip">
          <div><span class="k">租户</span><span class="v">{{ auth.userInfo?.tenant_name || '—' }}</span></div>
          <div><span class="k">账号</span><span class="v mono">{{ auth.userInfo?.username || '—' }}</span></div>
          <div><span class="k">角色</span><span class="v">{{ (auth.userInfo?.roles || []).join(' / ') || '—' }}</span></div>
          <div><span class="k">数据范围</span><span class="v mono">{{ auth.userInfo?.data_scope || '—' }}</span></div>
          <div><span class="k">权限点</span><span class="v mono">{{ auth.userInfo?.permissions.length || 0 }}</span></div>
        </div>

        <div class="metric-grid">
          <div v-for="metric in metrics" :key="metric.label" class="stat-card">
            <div class="stat-label">{{ metric.label }}</div>
            <div class="stat-value mono">{{ metric.value }}</div>
            <div class="metric-note">{{ metric.note }}</div>
          </div>
        </div>

        <h2 class="section-title">管理入口</h2>
        <div class="shortcut-grid">
          <button
            v-for="item in shortcuts.filter((s) => auth.hasPermission(s.permission))"
            :key="item.path"
            class="shortcut"
            type="button"
            @click="router.push(item.path)"
          >
            <span class="shortcut-title">{{ item.title }}</span>
            <span class="shortcut-desc">{{ item.desc }}</span>
            <span class="shortcut-arrow mono">→</span>
          </button>
        </div>
      </div>
    </PagePanel>
  </div>
</template>

<style scoped>
.dashboard-body { flex: 1; min-height: 0; overflow: auto; padding-right: 2px; }
.identity-strip { display: flex; flex-wrap: wrap; margin-bottom: 18px; border: 1px solid var(--tw-line); }
.identity-strip > div { padding: 16px 22px; border-right: 1px solid var(--tw-line); }
.identity-strip > div:last-child { border-right: none; }
.identity-strip .k { display: block; font-size: 11px; color: var(--tw-ink-soft); margin-bottom: 6px; }
.identity-strip .v { font-size: 13px; font-weight: 600; }
.metric-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
.metric-note { margin-top: 12px; font-size: 11px; color: var(--tw-ink-soft); }
.section-title { font-size: 14px; font-weight: 600; margin: 26px 0 12px; }
.shortcut-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
.shortcut {
  position: relative; text-align: left; padding: 18px 20px; cursor: pointer;
  background: #fff; border: 1px solid var(--tw-line); border-radius: 6px;
  transition: border-color 0.15s;
}
.shortcut:hover { border-color: var(--tw-accent); }
.shortcut-title { display: block; font-size: 14px; font-weight: 600; }
.shortcut-desc { display: block; margin-top: 6px; font-size: 12px; color: var(--tw-ink-soft); }
.shortcut-arrow { position: absolute; right: 20px; top: 18px; color: var(--tw-ink-soft); }
@media (max-width: 900px) {
  .metric-grid { grid-template-columns: repeat(2, 1fr); }
  .shortcut-grid { grid-template-columns: 1fr; }
}
</style>
