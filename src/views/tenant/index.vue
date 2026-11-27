<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import TreeTableLayout from '@/components/TreeTableLayout.vue'
import { tenantApi } from '@/api/tenant'
import { useAuthStore } from '@/stores/auth'
import type { Tenant, TenantPayload } from '@/types/tenant'

const auth = useAuthStore()
// 平台侧未定义独立的编辑权限点，编辑复用开通租户权限
const canCreate = computed(() => auth.hasPermission('platform:tenant:create'))
const canToggle = computed(() => auth.hasPermission('platform:tenant:toggle'))
const canRowAction = computed(() =>
  auth.hasAnyPermission('platform:tenant:create', 'platform:tenant:toggle'),
)

const loading = ref(false)
const rows = ref<Tenant[]>([])
const total = ref(0)
const query = reactive({ page: 1, size: 20, keyword: '', status: '' })
const dialogVisible = ref(false)
const editingId = ref<string | null>(null)
const saving = ref(false)
const form = reactive<TenantPayload>({ name: '', code: '', description: '' })

async function load(): Promise<void> {
  loading.value = true
  try {
    const data = await tenantApi.list({
      page: query.page,
      size: query.size,
      keyword: query.keyword || undefined,
      status: query.status || undefined,
    })
    rows.value = data.items
    total.value = data.total
  } finally {
    loading.value = false
  }
}

function openCreate(): void {
  editingId.value = null
  Object.assign(form, { name: '', code: '', description: '' })
  dialogVisible.value = true
}

function openEdit(row: Tenant): void {
  editingId.value = row.id
  Object.assign(form, { name: row.name, code: row.code, description: row.description ?? '' })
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
      await tenantApi.create({ name: form.name, code: form.code, description: form.description })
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
</script>

<template>
  <div class="page">
    <TreeTableLayout>
      <template #search>
        <el-input
          v-model="query.keyword"
          placeholder="搜索租户名称 / 编码"
          clearable
          style="width: 240px"
          @keyup.enter="query.page = 1; load()"
        />
        <el-select v-model="query.status" placeholder="状态" clearable style="width: 120px">
          <el-option label="启用" value="active" />
          <el-option label="停用" value="disabled" />
        </el-select>
        <el-button @click="query.page = 1; load()">查询</el-button>
        <div class="toolbar-spacer" />
        <span class="mono total-hint">TOTAL {{ total }}</span>
      </template>
      <template v-if="canCreate" #toolbar>
        <el-button type="primary" @click="openCreate">开通租户</el-button>
      </template>

      <template #table="{ height }">
        <el-table :data="rows" v-loading="loading" border stripe :height="height">
        <el-table-column prop="name" label="租户名称" min-width="160" />
        <el-table-column prop="code" label="租户编码" min-width="140">
          <template #default="{ row }"><span class="mono">{{ row.code }}</span></template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <span :class="['status-dot', row.status]" />
            {{ row.status === 'active' ? '启用' : '停用' }}
          </template>
        </el-table-column>
        <el-table-column prop="description" label="说明" min-width="200" show-overflow-tooltip />
        <el-table-column label="ID" min-width="200">
          <template #default="{ row }"><span class="mono muted">{{ row.id }}</span></template>
        </el-table-column>
        <el-table-column v-if="canRowAction" label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button v-if="canCreate" link type="primary" @click="openEdit(row)">编辑</el-button>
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
        <el-form-item label="说明">
          <el-input v-model="form.description" type="textarea" :rows="3" />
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
.muted { color: #8a97a6; font-size: 11px; }
.total-hint { color: var(--tw-ink-soft); font-size: 11px; }
</style>
