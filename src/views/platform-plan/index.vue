<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import TreeTableLayout from '@/components/TreeTableLayout.vue'
import { planApi } from '@/api/plan'
import { useAuthStore } from '@/stores/auth'
import type { FeatureOption, PlanItem, PlanPayload } from '@/types/plan'

const auth = useAuthStore()
const canCreate = computed(() => auth.hasPermission('platform:plan:create'))
const canUpdate = computed(() => auth.hasPermission('platform:plan:update'))
const canToggle = computed(() => auth.hasPermission('platform:plan:toggle'))
const canRowAction = computed(() => canCreate.value || canUpdate.value || canToggle.value)

const loading = ref(false)
const rows = ref<PlanItem[]>([])
const total = ref(0)
const keyword = ref('')
const status = ref('')
const featureOptions = ref<FeatureOption[]>([])
const dialogVisible = ref(false)
const editingId = ref<string | null>(null)
const saving = ref(false)
const form = reactive<PlanPayload>({
  name: '', code: '', sort: 0, is_default: false,
  max_users: 0, max_roles: 0, max_departments: 0, max_positions: 0,
  log_retention_days: 30, description: '', feature_ids: [],
})

async function load(): Promise<void> {
  loading.value = true
  try {
    const [plans, options] = await Promise.all([
      planApi.listPlans({ keyword: keyword.value || undefined, status: status.value || undefined }),
      planApi.featureOptions(),
    ])
    rows.value = plans.items
    total.value = plans.total
    featureOptions.value = options.items
  } finally {
    loading.value = false
  }
}

function openCreate(): void {
  editingId.value = null
  Object.assign(form, {
    name: '', code: '', sort: 0, is_default: false,
    max_users: 0, max_roles: 0, max_departments: 0, max_positions: 0,
    log_retention_days: 30, description: '', feature_ids: [],
  })
  dialogVisible.value = true
}

function openEdit(row: PlanItem): void {
  editingId.value = row.id
  Object.assign(form, {
    name: row.name, code: row.code, sort: row.sort, is_default: row.is_default,
    max_users: row.max_users, max_roles: row.max_roles,
    max_departments: row.max_departments, max_positions: row.max_positions,
    log_retention_days: row.log_retention_days, description: row.description ?? '',
    feature_ids: [...row.feature_ids],
  })
  dialogVisible.value = true
}

async function save(): Promise<void> {
  if (!form.name || (!editingId.value && !form.code)) {
    ElMessage.warning('请填写套餐名称与编码')
    return
  }
  saving.value = true
  try {
    if (editingId.value) {
      await planApi.updatePlan(editingId.value, form)
    } else {
      await planApi.createPlan(form)
    }
    ElMessage.success('保存成功，已同步订阅租户的菜单')
    dialogVisible.value = false
    await load()
  } finally {
    saving.value = false
  }
}

async function toggle(row: PlanItem): Promise<void> {
  const next = row.status === 'active' ? 'disabled' : 'active'
  try {
    await ElMessageBox.confirm(`确认${next === 'disabled' ? '停用' : '启用'}套餐「${row.name}」？`, '套餐状态', {
      type: 'warning',
    })
  } catch {
    return
  }
  await planApi.togglePlan(row.id, next)
  ElMessage.success('状态已更新')
  await load()
}

function limitLabel(value: number): string {
  return value === 0 ? '不限' : String(value)
}

onMounted(load)
</script>

<template>
  <div class="page">
    <TreeTableLayout>
      <template #search>
        <el-input
          v-model="keyword"
          placeholder="搜索套餐名称 / 编码"
          clearable
          style="width: 240px"
          @keyup.enter="load()"
        />
        <el-select v-model="status" placeholder="状态" clearable style="width: 120px">
          <el-option label="启用" value="active" />
          <el-option label="停用" value="disabled" />
        </el-select>
        <el-button @click="load()">查询</el-button>
        <div class="toolbar-spacer" />
        <span class="mono total-hint">TOTAL {{ total }}</span>
      </template>
      <template #toolbar>
        <el-button v-if="canCreate" type="primary" @click="openCreate">新增套餐</el-button>
      </template>

      <template #table="{ height }">
        <el-table :data="rows" v-loading="loading" border stripe :height="height">
          <el-table-column prop="name" label="套餐名称" min-width="140" />
          <el-table-column prop="code" label="编码" min-width="120">
            <template #default="{ row }"><span class="mono">{{ row.code }}</span></template>
          </el-table-column>
          <el-table-column label="配额（用户/角色/部门/岗位）" min-width="220">
            <template #default="{ row }">
              <span class="mono">
                {{ limitLabel(row.max_users) }} / {{ limitLabel(row.max_roles) }} /
                {{ limitLabel(row.max_departments) }} / {{ limitLabel(row.max_positions) }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="日志保留" width="110">
            <template #default="{ row }">{{ row.log_retention_days }} 天</template>
          </el-table-column>
          <el-table-column label="功能" min-width="200">
            <template #default="{ row }">
              <el-tag
                v-for="id in row.feature_ids"
                :key="id"
                size="small"
                class="feature-tag"
              >
                {{ featureOptions.find((f) => f.id === id)?.name || id }}
              </el-tag>
              <span v-if="!row.feature_ids.length">—</span>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="90">
            <template #default="{ row }">
              <span :class="['status-dot', row.status]" />
              {{ row.status === 'active' ? '启用' : '停用' }}
            </template>
          </el-table-column>
          <el-table-column v-if="canRowAction" label="操作" width="180" fixed="right">
            <template #default="{ row }">
              <el-button v-if="canUpdate" link type="primary" @click="openEdit(row)">编辑</el-button>
              <el-button v-if="canToggle" link :type="row.status === 'active' ? 'danger' : 'success'" @click="toggle(row)">
                {{ row.status === 'active' ? '停用' : '启用' }}
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </template>
    </TreeTableLayout>

    <el-dialog v-model="dialogVisible" :title="editingId ? '编辑套餐' : '新增套餐'" width="640px">
      <el-form label-position="top">
        <el-form-item label="套餐名称">
          <el-input v-model="form.name" maxlength="100" />
        </el-form-item>
        <el-form-item label="套餐编码">
          <el-input v-model="form.code" :disabled="!!editingId" maxlength="50" placeholder="小写字母、数字、下划线、短横线" />
        </el-form-item>
        <el-form-item label="套餐功能">
          <el-select v-model="form.feature_ids" multiple filterable style="width: 100%" placeholder="选择该套餐包含的功能">
            <el-option
              v-for="item in featureOptions"
              :key="item.id"
              :label="`${item.name}（${item.code}）`"
              :value="item.id"
            />
          </el-select>
          <div class="form-hint">仅已发布功能可勾选；保存后自动对账订阅租户的菜单。</div>
        </el-form-item>
        <div class="quota-grid">
          <el-form-item label="用户上限"><el-input-number v-model="form.max_users" :min="0" /></el-form-item>
          <el-form-item label="角色上限"><el-input-number v-model="form.max_roles" :min="0" /></el-form-item>
          <el-form-item label="部门上限"><el-input-number v-model="form.max_departments" :min="0" /></el-form-item>
          <el-form-item label="岗位上限"><el-input-number v-model="form.max_positions" :min="0" /></el-form-item>
          <el-form-item label="日志保留天数"><el-input-number v-model="form.log_retention_days" :min="0" /></el-form-item>
          <el-form-item label="排序"><el-input-number v-model="form.sort" :min="0" /></el-form-item>
        </div>
        <div class="form-hint">配额填 0 表示不限。</div>
        <el-form-item label="说明">
          <el-input v-model="form.description" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="save">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.status-dot { display: inline-block; width: 6px; height: 6px; border-radius: 50%; margin-right: 6px; }
.status-dot.active { background: #2c7a52; }
.status-dot.disabled { background: #c8422e; }
.feature-tag { margin: 0 4px 4px 0; }
.total-hint { color: var(--tw-ink-soft); font-size: 11px; }
.quota-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0 16px; }
.form-hint { margin-top: 4px; font-size: 11px; line-height: 1.6; color: var(--tw-ink-soft); }
</style>
