<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import TreeTableLayout from '@/components/TreeTableLayout.vue'
import { roleApi } from '@/api/role'
import { menuApi } from '@/api/menu'
import { useAuthStore } from '@/stores/auth'
import type { MenuItem } from '@/types/menu'
import type { RoleItem, RolePayload } from '@/types/role'

const auth = useAuthStore()
const canCreate = computed(() => auth.hasPermission('system:role:create'))
const canGrant = computed(() => auth.hasPermission('system:role:grant'))
const canDelete = computed(() => auth.hasPermission('system:role:delete'))
const canRowAction = computed(() =>
  auth.hasAnyPermission('system:role:create', 'system:role:grant', 'system:role:delete'),
)

interface TreeApi {
  getCheckedKeys: (leafOnly?: boolean) => Array<string | number>
  setCheckedKeys: (keys: Array<string | number>) => void
}

const loading = ref(false)
const rows = ref<RoleItem[]>([])
const total = ref(0)
const menuTree = ref<MenuItem[]>([])
const treeRef = ref<TreeApi | null>(null)
const query = reactive({ page: 1, size: 20, keyword: '', status: '' })
const dialogVisible = ref(false)
const editingId = ref<string | null>(null)
const saving = ref(false)
const form = reactive<RolePayload>({
  name: '', code: '', data_scope: 'self', description: '', menu_ids: [],
})

const scopeLabels: Record<string, string> = {
  self: '本人', team: '本团队', dept: '本部门', tenant: '本租户',
}

async function load(): Promise<void> {
  loading.value = true
  try {
    const data = await roleApi.list({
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

async function loadMenus(): Promise<void> {
  menuTree.value = await menuApi.tree()
}

function openCreate(): void {
  editingId.value = null
  Object.assign(form, { name: '', code: '', data_scope: 'self', description: '', menu_ids: [] })
  dialogVisible.value = true
  nextTick(() => treeRef.value?.setCheckedKeys([]))
}

function openEdit(row: RoleItem): void {
  editingId.value = row.id
  Object.assign(form, {
    name: row.name,
    code: row.code,
    data_scope: row.data_scope,
    description: row.description ?? '',
    menu_ids: [...row.menu_ids],
  })
  dialogVisible.value = true
  nextTick(() => treeRef.value?.setCheckedKeys(form.menu_ids))
}

async function save(): Promise<void> {
  if (!form.name || (!editingId.value && !form.code)) {
    ElMessage.warning('请填写角色名称与编码')
    return
  }
  saving.value = true
  try {
    const checked = (treeRef.value?.getCheckedKeys(false) ?? []).map(String)
    if (editingId.value) {
      await roleApi.update(editingId.value, {
        name: form.name,
        data_scope: form.data_scope,
        description: form.description,
        menu_ids: checked,
      })
    } else {
      await roleApi.create({
        name: form.name,
        code: form.code,
        data_scope: form.data_scope,
        description: form.description,
        menu_ids: checked,
      })
    }
    ElMessage.success('保存成功，权限即时生效')
    dialogVisible.value = false
    await load()
  } finally {
    saving.value = false
  }
}

async function copyRole(row: RoleItem): Promise<void> {
  let name: string
  let code: string
  try {
    name = (await ElMessageBox.prompt('新角色名称', '复制角色', {
      inputValue: `${row.name} 副本`, confirmButtonText: '下一步',
    })).value
    code = (await ElMessageBox.prompt('新角色编码（唯一）', '复制角色', {
      inputValue: `${row.code}_copy`, confirmButtonText: '确认复制',
    })).value
  } catch {
    return
  }
  await roleApi.copy(row.id, name, code)
  ElMessage.success('角色已复制')
  await load()
}

async function removeRole(row: RoleItem): Promise<void> {
  try {
    await ElMessageBox.confirm(`确认删除角色「${row.name}」？`, '删除角色', { type: 'warning' })
  } catch {
    return
  }
  await roleApi.remove(row.id)
  ElMessage.success('角色已删除')
  await load()
}

onMounted(async () => {
  await Promise.all([load(), loadMenus()])
})
</script>

<template>
  <div class="page">
    <TreeTableLayout>
      <template #search>
        <el-input
          v-model="query.keyword"
          placeholder="搜索角色名称 / 编码"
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
      </template>
      <template v-if="canCreate" #toolbar>
        <el-button type="primary" @click="openCreate">新增角色</el-button>
      </template>

      <template #table="{ height }">
        <el-table :data="rows" v-loading="loading" border stripe :height="height">
        <el-table-column prop="name" label="角色名称" min-width="140" />
        <el-table-column prop="code" label="编码" min-width="140">
          <template #default="{ row }"><span class="mono">{{ row.code }}</span></template>
        </el-table-column>
        <el-table-column label="数据范围" width="110">
          <template #default="{ row }">
            <span class="mono">{{ scopeLabels[row.data_scope] ?? row.data_scope }}</span>
          </template>
        </el-table-column>
        <el-table-column label="来源" width="90">
          <template #default="{ row }">
            <el-tag v-if="row.is_builtin" size="small" type="info">内置</el-tag>
            <el-tag v-else size="small">自定义</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="description" label="说明" min-width="180" show-overflow-tooltip />
        <el-table-column v-if="canRowAction" label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button v-if="canGrant" link type="primary" @click="openEdit(row)">授权</el-button>
            <el-button v-if="canCreate" link type="primary" @click="copyRole(row)">复制</el-button>
            <el-button v-if="canDelete && !row.is_builtin" link type="danger" @click="removeRole(row)">删除</el-button>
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

    <el-dialog v-model="dialogVisible" :title="editingId ? `编辑角色 · ${form.name}` : '新增角色'" width="560px">
      <el-form label-position="top">
        <el-form-item label="角色名称">
          <el-input v-model="form.name" maxlength="100" />
        </el-form-item>
        <el-form-item label="角色编码">
          <el-input v-model="form.code" :disabled="!!editingId" maxlength="64" />
        </el-form-item>
        <el-form-item label="数据范围">
          <el-select v-model="form.data_scope" style="width: 100%">
            <el-option label="本人" value="self" />
            <el-option label="本团队" value="team" />
            <el-option label="本部门" value="dept" />
            <el-option label="本租户" value="tenant" />
          </el-select>
        </el-form-item>
        <el-form-item label="说明">
          <el-input v-model="form.description" type="textarea" :rows="2" />
        </el-form-item>
        <el-form-item label="菜单与权限点">
          <div class="tree-box">
            <el-tree
              ref="treeRef"
              :data="menuTree"
              show-checkbox
              node-key="id"
              default-expand-all
              :props="{ label: 'name', children: 'children' }"
            />
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="save">保存授权</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.tree-box { width: 100%; max-height: 260px; overflow: auto; border: 1px solid var(--tw-line); padding: 10px; }
.total-hint { color: var(--tw-ink-soft); font-size: 11px; }
</style>
