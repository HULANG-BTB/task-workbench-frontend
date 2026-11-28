<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import TreeTableLayout from '@/components/TreeTableLayout.vue'
import { tenantApi } from '@/api/tenant'
import { planApi } from '@/api/plan'
import { useAuthStore } from '@/stores/auth'
import type { Tenant, TenantPayload } from '@/types/tenant'
import type { PlanItem, SubscriptionItem } from '@/types/plan'
import { formatDateTime } from '@/utils/format'

const auth = useAuthStore()
const canCreate = computed(() => auth.hasPermission('platform:tenant:create'))
const canToggle = computed(() => auth.hasPermission('platform:tenant:toggle'))
const canPlan = computed(() => auth.hasPermission('platform:tenant:plan'))
const canRowAction = computed(() =>
  auth.hasAnyPermission('platform:tenant:create', 'platform:tenant:toggle', 'platform:tenant:plan'),
)

const loading = ref(false)
const rows = ref<Tenant[]>([])
const total = ref(0)
const plans = ref<PlanItem[]>([])
const query = reactive({ page: 1, size: 20, keyword: '', status: '', plan_code: '' })
const dialogVisible = ref(false)
const editingId = ref<string | null>(null)
const saving = ref(false)
const form = reactive<TenantPayload>({ name: '', code: '', description: '', plan_code: '' })
const planDialogVisible = ref(false)
const planTarget = ref<Tenant | null>(null)
const planChoice = ref('')
const planReason = ref('')
const historyVisible = ref(false)
const historyRows = ref<SubscriptionItem[]>([])

async function load(): Promise<void> {
  loading.value = true
  try {
    const data = await tenantApi.list({
      page: query.page,
      size: query.size,
      keyword: query.keyword || undefined,
      status: query.status || undefined,
    })
    // 套餐筛选在前端做（租户页数据量小，后端保持简单分页契约）
    rows.value = query.plan_code
      ? data.items.filter((item) => item.plan_code === query.plan_code)
      : data.items
    total.value = query.plan_code ? rows.value.length : data.total
  } finally {
    loading.value = false
  }
}

async function loadPlans(): Promise<void> {
  plans.value = (await planApi.listPlans({ status: 'active' })).items
}

function openCreate(): void {
  editingId.value = null
  Object.assign(form, {
    name: '', code: '', description: '',
    plan_code: plans.value.find((item) => item.is_default)?.code || '',
  })
  dialogVisible.value = true
}

function openEdit(row: Tenant): void {
  editingId.value = row.id
  Object.assign(form, {
    name: row.name, code: row.code, description: row.description ?? '',
    plan_code: row.plan_code ?? '',
  })
  dialogVisible.value = true
}

async function save(): Promise<void> {
  if (!form.name || !form.code) {
    ElMessage.warning('请填写租户名称与编码')
    return
  }
  saving.value = true
  try {
    if (editingId.value) {
      await tenantApi.update(editingId.value, { name: form.name, description: form.description })
    } else {
      await tenantApi.create({
        name: form.name, code: form.code, description: form.description,
        plan_code: form.plan_code || undefined,
      })
    }
    ElMessage.success('保存成功')
    dialogVisible.value = false
    await load()
  } finally {
    saving.value = false
  }
}

async function toggle(row: Tenant): Promise<void> {
  const next = row.status === 'active' ? 'disabled' : 'active'
  try {
    await ElMessageBox.confirm(
      next === 'disabled' ? `停用后「${row.name}」下所有用户将无法登录，数据保留。确认停用？` : `确认重新启用「${row.name}」？`,
      next === 'disabled' ? '停用租户' : '启用租户',
      { type: 'warning', confirmButtonText: '确认', cancelButtonText: '取消' },
    )
  } catch {
    return
  }
  await tenantApi.toggle(row.id, next)
  ElMessage.success(next === 'disabled' ? '租户已停用' : '租户已启用')
  await load()
}

function openPlan(row: Tenant): void {
  planTarget.value = row
  planChoice.value = row.plan_id || ''
  planReason.value = ''
  planDialogVisible.value = true
}

async function changePlan(): Promise<void> {
  if (!planTarget.value || !planChoice.value) {
    ElMessage.warning('请选择目标套餐')
    return
  }
  await planApi.changePlan(planTarget.value.id, planChoice.value, planReason.value || undefined)
  ElMessage.success('套餐已变更，租户菜单已自动对账')
  planDialogVisible.value = false
  await load()
}

async function showHistory(row: Tenant): Promise<void> {
  const data = await planApi.subscriptions(row.id)
  historyRows.value = data.items
  historyVisible.value = true
}

function planName(code: string | null): string {
  return plans.value.find((item) => item.code === code)?.name || code || '—'
}

function planStatusText(status: string): string {
  return { active: '生效中', grace: '宽限期', expired: '已到期' }[status] || status
}

function changeTypeText(type: string): string {
  return {
    create: '开通', upgrade: '升级', downgrade: '降级', renew: '续费',
  }[type] || type
}

onMounted(async () => {
  await loadPlans()
  await load()
})
</script>

<template>
  <div class="page">
    <TreeTableLayout>
      <template #search>
        <el-input
          v-model="query.keyword"
          placeholder="搜索租户名称 / 编码"
          clearable
          style="width: 220px"
          @keyup.enter="query.page = 1; load()"
        />
        <el-select v-model="query.status" placeholder="状态" clearable style="width: 110px">
          <el-option label="启用" value="active" />
          <el-option label="停用" value="disabled" />
        </el-select>
        <el-select v-model="query.plan_code" placeholder="套餐" clearable style="width: 130px" @change="query.page = 1; load()">
          <el-option v-for="item in plans" :key="item.code" :label="item.name" :value="item.code" />
        </el-select>
        <el-button @click="query.page = 1; load()">查询</el-button>
        <div class="toolbar-spacer" />
        <span class="mono total-hint">TOTAL {{ total }}</span>
      </template>
      <template #toolbar>
        <el-button v-if="canCreate" type="primary" @click="openCreate">开通租户</el-button>
      </template>

      <template #table="{ height }">
        <el-table :data="rows" v-loading="loading" border stripe :height="height">
          <el-table-column prop="name" label="租户名称" min-width="150" />
          <el-table-column prop="code" label="租户编码" min-width="130">
            <template #default="{ row }"><span class="mono">{{ row.code }}</span></template>
          </el-table-column>
          <el-table-column label="套餐" min-width="120">
            <template #default="{ row }">
              <el-tag size="small" :type="row.plan_code === 'platform' ? 'warning' : 'primary'">
                {{ planName(row.plan_code) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="套餐状态" width="110">
            <template #default="{ row }">
              <span :class="['status-dot', row.plan_status]" />
              {{ planStatusText(row.plan_status) }}
            </template>
          </el-table-column>
          <el-table-column label="到期时间" min-width="170">
            <template #default="{ row }">
              <span class="mono muted">{{ row.plan_expires_at ? formatDateTime(row.plan_expires_at) : '不限期' }}</span>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="90">
            <template #default="{ row }">
              <span :class="['status-dot', row.status]" />
              {{ row.status === 'active' ? '启用' : '停用' }}
            </template>
          </el-table-column>
          <el-table-column prop="description" label="说明" min-width="180" show-overflow-tooltip />
          <el-table-column v-if="canRowAction" label="操作" width="280" fixed="right">
            <template #default="{ row }">
              <el-button v-if="canCreate" link type="primary" @click="openEdit(row)">编辑</el-button>
              <el-button v-if="canPlan" link type="primary" @click="openPlan(row)">变更套餐</el-button>
              <el-button link type="info" @click="showHistory(row)">订阅记录</el-button>
              <el-button v-if="canToggle" link :type="row.status === 'active' ? 'danger' : 'success'" @click="toggle(row)">
                {{ row.status === 'active' ? '停用' : '启用' }}
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </template>

      <template #footer>
        <div class="pagination">
          <el-pagination
            v-model:current-page="query.page"
            v-model:page-size="query.size"
            :total="total"
            layout="prev, pager, next, sizes"
            :page-sizes="[10, 20, 50]"
            @current-change="load"
            @size-change="query.page = 1; load()"
          />
        </div>
      </template>
    </TreeTableLayout>

    <el-dialog v-model="dialogVisible" :title="editingId ? '编辑租户' : '开通租户'" width="480px">
      <el-form label-position="top">
        <el-form-item label="租户名称">
          <el-input v-model="form.name" maxlength="100" />
        </el-form-item>
        <el-form-item label="租户编码">
          <el-input v-model="form.code" :disabled="!!editingId" maxlength="50" placeholder="字母、数字、下划线、短横线" />
        </el-form-item>
        <el-form-item v-if="!editingId" label="套餐">
          <el-select v-model="form.plan_code" style="width: 100%">
            <el-option v-for="item in plans" :key="item.code" :label="item.name" :value="item.code" />
          </el-select>
        </el-form-item>
        <el-form-item label="说明">
          <el-input v-model="form.description" type="textarea" :rows="3" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="save">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="planDialogVisible" title="变更租户套餐" width="480px">
      <div class="dialog-sub">租户：{{ planTarget?.name }}（{{ planTarget?.code }}）</div>
      <el-form label-position="top">
        <el-form-item label="目标套餐">
          <el-select v-model="planChoice" style="width: 100%">
            <el-option
              v-for="item in plans"
              :key="item.id"
              :label="`${item.name}（${item.code}）`"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="变更原因">
          <el-input v-model="planReason" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <div class="form-hint">保存后立即对该租户执行菜单对账：新增功能自动上线，移除功能仅隐藏不删除。</div>
      <template #footer>
        <el-button @click="planDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="changePlan">确认变更</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="historyVisible" title="订阅变更记录" width="820px">
      <el-table :data="historyRows" border size="small">
        <el-table-column prop="plan_name" label="套餐" min-width="120" />
        <el-table-column label="变更类型" width="100">
          <template #default="{ row }">{{ changeTypeText(row.change_type) }}</template>
        </el-table-column>
        <el-table-column label="起始时间" min-width="170">
          <template #default="{ row }">{{ formatDateTime(row.start_at) }}</template>
        </el-table-column>
        <el-table-column label="结束时间" min-width="170">
          <template #default="{ row }">{{ row.end_at ? formatDateTime(row.end_at) : '—' }}</template>
        </el-table-column>
        <el-table-column prop="operator_name" label="操作人" min-width="110">
          <template #default="{ row }">{{ row.operator_name || '—' }}</template>
        </el-table-column>
        <el-table-column prop="reason" label="原因" min-width="160" show-overflow-tooltip />
      </el-table>
    </el-dialog>
  </div>
</template>

<style scoped>
.status-dot { display: inline-block; width: 6px; height: 6px; border-radius: 50%; margin-right: 6px; }
.status-dot.active { background: #2c7a52; }
.status-dot.disabled, .status-dot.expired { background: #c8422e; }
.status-dot.grace { background: #b8730a; }
.muted { color: #8a97a6; font-size: 11px; }
.total-hint { color: var(--tw-ink-soft); font-size: 11px; }
.dialog-sub { margin-bottom: 12px; font-size: 12px; color: var(--tw-ink-soft); }
.form-hint { margin-top: 6px; font-size: 11px; line-height: 1.6; color: var(--tw-ink-soft); }
</style>
