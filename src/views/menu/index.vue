<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import TreeTableLayout from '@/components/TreeTableLayout.vue'
import { menuApi } from '@/api/menu'
import { useAuthStore } from '@/stores/auth'
import type { MenuItem, MenuPayload } from '@/types/menu'

const auth = useAuthStore()
const canCreate = computed(() => auth.hasPermission('system:menu:create'))
const canUpdate = computed(() => auth.hasPermission('system:menu:update'))
const canDelete = computed(() => auth.hasPermission('system:menu:delete'))
const canRowAction = computed(() =>
  auth.hasAnyPermission('system:menu:create', 'system:menu:update', 'system:menu:delete'),
)

const loading = ref(false)
const rows = ref<MenuItem[]>([])
const keyword = ref('')
const options = ref<Array<{ id: string; label: string }>>([])
const dialogVisible = ref(false)
const editingId = ref<string | null>(null)
const saving = ref(false)
const form = reactive<MenuPayload>({
  name: '', parent_id: null, type: 'menu', path: '', component: '',
  icon: '', permission: '', sort: 0, visible: true,
})

function flatten(nodes: MenuItem[], depth = 0, acc: Array<{ id: string; label: string }> = []) {
  for (const node of nodes) {
    acc.push({ id: node.id, label: `${'　'.repeat(depth)}${node.name}` })
    flatten(node.children ?? [], depth + 1, acc)
  }
  return acc
}

function countMenus(nodes: MenuItem[]): number {
  return nodes.reduce((sum, node) => sum + 1 + countMenus(node.children ?? []), 0)
}

const filteredRows = computed<MenuItem[]>(() => {
  const key = keyword.value.trim()
  if (!key) return rows.value
  const filter = (items: MenuItem[]): MenuItem[] =>
    items.reduce<MenuItem[]>((acc, item) => {
      const children = filter(item.children ?? [])
      if (item.name.includes(key) || item.permission?.includes(key) || children.length) {
        acc.push({ ...item, children })
      }
      return acc
    }, [])
  return filter(rows.value)
})

async function load(): Promise<void> {
  loading.value = true
  try {
    const tree = await menuApi.tree()
    rows.value = tree
    options.value = flatten(tree)
  } finally {
    loading.value = false
  }
}

function openCreate(parentId: string | null = null): void {
  editingId.value = null
  Object.assign(form, {
    name: '', parent_id: parentId, type: 'menu', path: '', component: '',
    icon: '', permission: '', sort: 0, visible: true,
  })
  dialogVisible.value = true
}

function openEdit(row: MenuItem): void {
  editingId.value = row.id
  Object.assign(form, {
    name: row.name,
    parent_id: row.parent_id,
    type: row.type,
    path: row.path ?? '',
    component: row.component ?? '',
    icon: row.icon ?? '',
    permission: row.permission ?? '',
    sort: row.sort,
    visible: row.visible,
  })
  dialogVisible.value = true
}

async function save(): Promise<void> {
  if (!form.name) {
    ElMessage.warning('请填写菜单名称')
    return
  }
  saving.value = true
  try {
    const payload: MenuPayload = {
      name: form.name,
      parent_id: form.parent_id || null,
      type: form.type,
      path: form.path || undefined,
      component: form.component || undefined,
      icon: form.icon || undefined,
      permission: form.permission || undefined,
      sort: form.sort ?? 0,
      visible: form.visible ?? true,
    }
    if (editingId.value) {
      await menuApi.update(editingId.value, payload)
    } else {
      await menuApi.create(payload)
    }
    ElMessage.success('保存成功')
    dialogVisible.value = false
    await load()
  } finally {
    saving.value = false
  }
}

async function remove(row: MenuItem): Promise<void> {
  try {
    await ElMessageBox.confirm(`确认删除菜单「${row.name}」？存在子菜单或已授权角色时将被阻止。`, '删除菜单', {
      type: 'warning',
    })
  } catch {
    return
  }
  await menuApi.remove(row.id)
  ElMessage.success('菜单已删除')
  await load()
}

onMounted(load)
</script>

<template>
  <div class="page">
    <TreeTableLayout>
      <template #search>
        <el-input
          v-model="keyword"
          placeholder="搜索菜单名称 / 权限点"
          clearable
          style="width: 240px"
        />
        <div class="toolbar-spacer" />
        <span class="mono total-hint">TOTAL {{ countMenus(filteredRows) }}</span>
      </template>
      <template v-if="canCreate" #toolbar>
        <el-button type="primary" @click="openCreate()">新增顶级菜单</el-button>
      </template>

      <template #table="{ height }">
        <el-table
          :data="filteredRows"
          v-loading="loading"
          border
          :height="height"
          row-key="id"
          :tree-props="{ children: 'children' }"
          default-expand-all
        >
        <el-table-column prop="name" label="名称" min-width="200" />
        <el-table-column label="类型" width="100">
          <template #default="{ row }">
            <el-tag size="small" :type="row.type === 'button' ? 'warning' : row.type === 'directory' ? 'info' : 'primary'">
              {{ row.type === 'button' ? '按钮' : row.type === 'directory' ? '目录' : '菜单' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="path" label="路径" min-width="170">
          <template #default="{ row }"><span class="mono">{{ row.path || '—' }}</span></template>
        </el-table-column>
        <el-table-column label="权限点" min-width="170">
          <template #default="{ row }"><span class="mono">{{ row.permission || '—' }}</span></template>
        </el-table-column>
        <el-table-column prop="sort" label="排序" width="80" />
        <el-table-column label="状态" width="90">
          <template #default="{ row }">{{ row.status === 'active' ? '启用' : '停用' }}</template>
        </el-table-column>
        <el-table-column v-if="canRowAction" label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button v-if="canCreate && row.type !== 'button'" link type="primary" @click="openCreate(row.id)">新增子项</el-button>
            <el-button v-if="canUpdate" link type="primary" @click="openEdit(row)">编辑</el-button>
            <el-button v-if="canDelete" link type="danger" @click="remove(row)">删除</el-button>
          </template>
        </el-table-column>
        </el-table>
      </template>
    </TreeTableLayout>

    <el-dialog v-model="dialogVisible" :title="editingId ? '编辑菜单' : '新增菜单'" width="540px">
      <el-form label-position="top">
        <el-form-item label="菜单名称">
          <el-input v-model="form.name" maxlength="100" />
        </el-form-item>
        <el-form-item label="上级菜单">
          <el-select v-model="form.parent_id" clearable placeholder="不选则为顶级" style="width: 100%">
            <el-option v-for="opt in options" :key="opt.id" :label="opt.label" :value="opt.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="类型">
          <el-radio-group v-model="form.type">
            <el-radio value="directory">目录</el-radio>
            <el-radio value="menu">菜单</el-radio>
            <el-radio value="button">按钮</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="路由路径">
          <el-input v-model="form.path" placeholder="/system/user" />
        </el-form-item>
        <el-form-item label="权限点">
          <el-input v-model="form.permission" placeholder="system:user:list" />
        </el-form-item>
        <el-form-item label="图标">
          <el-input v-model="form.icon" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sort" :min="0" />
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
.total-hint { color: var(--tw-ink-soft); font-size: 11px; }
</style>
