<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { planApi } from '@/api/plan'
import type { MyPlan } from '@/types/plan'
import { formatDateTime } from '@/utils/format'

const loading = ref(false)
const plan = ref<MyPlan | null>(null)

const quotaRows = computed(() => {
  if (!plan.value) return []
  const labels: Record<string, string> = {
    max_users: '用户数', max_roles: '角色数',
    max_departments: '部门数', max_positions: '岗位数',
  }
  return Object.entries(plan.value.limits).map(([key, limit]) => {
    const resource = key.replace(/^max_/, '')
    const used = plan.value?.used[resource] ?? 0
    return {
      key, label: labels[key] || resource, used, limit,
      percent: limit ? Math.min(100, Math.round((used / limit) * 100)) : 0,
      unlimited: limit === 0,
    }
  })
})

const statusText = computed(() => {
  const map: Record<string, string> = {
    active: '生效中', grace: '宽限期（只读）', expired: '已到期',
  }
  return map[plan.value?.plan_status || 'active'] || plan.value?.plan_status || '-'
})

async function load(): Promise<void> {
  loading.value = true
  try {
    plan.value = await planApi.myPlan()
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '加载套餐信息失败')
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <div v-loading="loading" class="my-plan">
    <section class="plan-card">
      <div class="plan-head">
        <div>
          <div class="eyebrow mono">CURRENT SUBSCRIPTION</div>
          <h2>{{ plan?.name || '—' }}</h2>
          <div class="plan-code mono">{{ plan?.code || '-' }}</div>
        </div>
        <div class="plan-status" :class="plan?.plan_status || 'active'">{{ statusText }}</div>
      </div>
      <div class="plan-meta">
        <div>
          <span class="meta-label">到期时间</span>
          <span class="mono">{{ plan?.expires_at ? formatDateTime(plan.expires_at) : '不限期' }}</span>
        </div>
        <div>
          <span class="meta-label">日志保留</span>
          <span class="mono">{{ plan?.log_retention_days ?? 0 }} 天</span>
        </div>
      </div>
      <div v-if="plan?.plan_status === 'grace'" class="notice">
        套餐已到期，当前处于只读宽限期。请联系平台管理员续费以恢复写操作。
      </div>
      <div v-if="plan?.plan_status === 'expired'" class="notice danger">
        套餐已过期，数据已保留。请联系平台管理员续费后重新登录。
      </div>
    </section>

    <section class="panel">
      <h3>资源用量</h3>
      <div v-for="row in quotaRows" :key="row.key" class="quota-row">
        <div class="quota-head">
          <span>{{ row.label }}</span>
          <span class="mono">
            {{ row.used }} <template v-if="!row.unlimited">/ {{ row.limit }}</template>
            <template v-else>/ 不限</template>
          </span>
        </div>
        <el-progress
          :percentage="row.percent"
          :show-text="false"
          :status="!row.unlimited && row.percent >= 100 ? 'exception' : undefined"
        />
      </div>
    </section>

    <section class="panel">
      <h3>已开通功能</h3>
      <div v-if="!plan?.features.length" class="muted">当前套餐未包含可选功能</div>
      <div class="feature-grid">
        <div v-for="item in plan?.features || []" :key="item.code" class="feature-card">
          <div class="feature-name">{{ item.name }}</div>
          <div class="mono feature-code">{{ item.code }}</div>
          <div class="muted">{{ item.category || '基础能力' }}</div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.my-plan { max-width: 960px; display: flex; flex-direction: column; gap: 16px; }
.plan-card, .panel {
  background: #fff; border: 1px solid var(--tw-line); border-radius: 6px; padding: 20px;
}
.plan-head { display: flex; align-items: flex-start; justify-content: space-between; }
.eyebrow { font-size: 10px; letter-spacing: 0.12em; color: var(--tw-ink-soft); }
.plan-head h2 { margin: 6px 0 4px; font-size: 22px; }
.plan-code { font-size: 12px; color: var(--tw-ink-soft); }
.plan-status {
  font-size: 12px; padding: 4px 10px; border: 1px solid #2c7a52; color: #2c7a52;
}
.plan-status.grace { border-color: #b8730a; color: #b8730a; }
.plan-status.expired { border-color: #c8422e; color: #c8422e; }
.plan-meta { display: flex; gap: 48px; margin-top: 20px; }
.plan-meta > div { display: flex; flex-direction: column; gap: 4px; font-size: 13px; }
.meta-label { font-size: 11px; color: var(--tw-ink-soft); }
.notice {
  margin-top: 16px; padding: 10px 14px; font-size: 12px;
  background: #fff8e6; border-left: 3px solid #b8730a; color: #8a5a08;
}
.notice.danger { background: #fdefec; border-color: #c8422e; color: #a23422; }
.panel h3 { margin: 0 0 18px; font-size: 14px; }
.quota-row { margin-bottom: 16px; }
.quota-head { display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 6px; }
.feature-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 12px; }
.feature-card { border: 1px solid var(--tw-line); padding: 12px; }
.feature-name { font-size: 13px; font-weight: 600; }
.feature-code { font-size: 11px; color: var(--tw-ink-soft); margin: 4px 0; }
.muted { color: var(--tw-ink-soft); font-size: 11px; }
</style>
