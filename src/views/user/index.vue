<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { userApi } from '@/api/user'
import { roleApi } from '@/api/role'
import type { RoleOption } from '@/types/role'
import type { UserItem, UserPayload } from '@/types/user'

const loading = ref(false)
const rows = ref<UserItem[]>([])
const total = ref(0)
const roleOptions = ref<RoleOption[]>([])
const query = reactive({ page: 1, size: 20, keyword: '', status: '', dept_id: '' })
const dialogVisible = ref(false)
const editingId = ref<string | null>(null)
const saving = ref(false)
const form = reactive<UserPayload>({
  username: '', password: '', real_name: '', phone: '', email: '',
  status: 'active', role_ids: [],
})

async function load(): Promise<void> {
  loading.value = true
  try {
    const data = await userApi.list({
      page: query.page,
      size: query.size,
      keyword: query.keyword || undefined,
      status: query.status || undefined,
      dept_id: query.dept_id || undefined,
    })
    rows.value = data.items
    total.value = data.total
  } finally {
    loading.value = false
  }
}

async function loadRoles(): Promise<void> {
  roleOptions.value = await roleApi.options()
}

onMounted(() => { void loadRoles() })

function openCreate(): void {
  editingId.value = null
  Object.assign(form, {
    username: '', password: '', real_name: '', phone: '', email: '',
    status: 'active', role_ids: [],
  })
  dialogVisible.value = true
}

function openEdit(row: UserItem): void {
  editingId.value = row.id
  Object.assign(form, {
    real_name: row.real_name,
    phone: row.phone ?? '',
    email: row.email ?? '',
    status: row.status,
    role_ids: [...row.role_ids],
  })
  dialogVisible.value = true
}

async function save(): Promise<void> {
  if (!form.real_name) {
    ElMessage.warning('请填写姓名')
    return
  }
  if (!editingId.value && (!form.username || !form.password)) {
    ElMessage.warning('请填写账号与初始密码（至少 8 位）')
    return
  }
  saving.value = true
  try {
    if (editingId.value) {
      await userApi.update(editingId.value, {
        real_name: form.real_name,
        phone: form.phone || undefined,
        email: form.email || undefined,
        status: form.status,
        role_ids: form.role_ids,
      })
    } else {
      await userApi.create({
        username: form.username!,
        password: form.password!,
        real_name: form.real_name,
        phone: form.phone || undefined,
        email: form.email || undefined,
        role_ids: form.role_ids,
      })
    }
    ElMessage.success('保存成功')
    dialogVisible.value = false
    await load()
  } finally {
    saving.value = false
  }
}

async function resetPassword(row: UserItem): Promise<void> {
  let password: string
  try {
    const result = await ElMessageBox.prompt(
      `为「${row.username}」设置新密码（至少 8 位）`, '重置密码',
      { inputType: 'password', inputPlaceholder: 'New@12345', confirmButtonText: '确认重置' },
    )
    password = result.value
  } catch {
    return
  }
  if (password.length < 8) {
    ElMessage.warning('密码至少 8 位')
    return
  }
  await userApi.resetPassword(row.id, password)
  ElMessage.success('密码已重置，请告知用户重新登录')
}

async function quickToggle(row: UserItem): Promise<void> {
  const next = row.status === 'active' ? 'disabled' : 'active'
  try {
    await ElMessageBox.confirm(
      next === 'disabled' ? '禁用后该用户将无法登录，历史任务与周报保留。确认禁用？' : '确认启用该用户？',
      next === 'disabled' ? '禁用用户' : '启用用户',
      { type: 'warning' },
    )
  } catch {
    return
  }
  await userApi.update(row.id, { status: next })
  ElMessage.success('操作成功')
  await load()
}
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">用户管理</h1>
        <p class="page-desc">账号租户内唯一；列表姓名与手机号脱敏展示</p>
      </div>
      <el-button type="primary" @click="openCreate">新增用户</el-button>
    </div>

    <div class="panel" style="padding: 16px">
      <div class="toolbar">
        <el-input
          v-model="query.keyword"
          placeholder="搜索账号 / 姓名 / 手机号"
          clearable
          style="width: 240px"
          @keyup.enter="query.page = 1; load()"
        />
        <el-select v-model="query.status" placeholder="状态" clearable style="width: 120px">
          <el-option label="启用" value="active" />
          <el-option label="禁用" value="disabled" />
        </el-select>
        <el-button @click="query.page = 1; load()">查询</el-button>
        <div class="toolbar-spacer" />
        <span class="mono total-hint">TOTAL {{ total }}</span>
      </div>

      <el-table :data="rows" v-loading="loading" border stripe>
        <el-table-column prop="username" label="账号" min-width="130">
          <template #default="{ row }"><span class="mono">{{ row.username }}</span></template>
        </el-table-column>
        <el-table-column prop="real_name" label="姓名" min-width="100" />
        <el-table-column prop="phone" label="手机号" min-width="130" />
        <el-table-column label="角色" min-width="180">
          <template #default="{ row }">
            <el-tag v-for="name in row.role_names" :key="name" size="small" style="margin-right: 4px">
              {{ name }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="数据范围" width="110">
          <template #default="{ row }"><span class="mono">{{ row.data_scope }}</span></template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <span :class="['status-dot', row.status]" />
            {{ row.status === 'active' ? '启用' : '禁用' }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
            <el-button link type="primary" @click="resetPassword(row)">重置密码</el-button>
            <el-button link :type="row.status === 'active' ? 'danger' : 'success'" @click="quickToggle(row)">
              {{ row.status === 'active' ? '禁用' : '启用' }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>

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
    </div>

    <el-dialog v-model="dialogVisible" :title="editingId ? '编辑用户' : '新增用户'" width="520px">
      <el-form label-position="top">
        <el-form-item v-if="!editingId" label="登录账号">
          <el-input v-model="form.username" maxlength="64" />
        </el-form-item>
        <el-form-item v-if="!editingId" label="初始密码">
          <el-input v-model="form.password" type="password" show-password maxlength="128" />
        </el-form-item>
        <el-form-item label="姓名">
          <el-input v-model="form.real_name" maxlength="100" />
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model="form.phone" maxlength="20" />
        </el-form-item>
        <el-form-item label="邮箱">
          <el-input v-model="form.email" />
        </el-form-item>
        <el-form-item label="角色">
          <el-select v-model="form.role_ids" multiple placeholder="可多选，权限取并集、数据范围取最大" style="width: 100%">
            <el-option
              v-for="role in roleOptions"
              :key="role.id"
              :label="`${role.name} · ${role.data_scope}`"
              :value="role.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item v-if="editingId" label="状态">
          <el-radio-group v-model="form.status">
            <el-radio value="active">启用</el-radio>
            <el-radio value="disabled">禁用</el-radio>
          </el-radio-group>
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
.total-hint { color: var(--tw-ink-soft); font-size: 11px; }
</style>
