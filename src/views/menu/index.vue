<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import TreeTableLayout from '@/components/TreeTableLayout.vue'
import { menuApi } from '@/api/menu'
import { useAuthStore } from '@/stores/auth'
import { isRegisteredView, viewGroups, viewLabel } from '@/views/entry'
import type { MenuItem, MenuPayload, PermissionOption } from '@/types/menu'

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
const permissionOptions = ref<PermissionOption[]>([])
const permissionKeyword = ref('')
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

/** 历史菜单可能关联了尚未登记的组件：下拉框补一条，避免编辑时回显成空 */
const unregisteredComponent = computed(() => {
  const key = form.component?.trim()
  return key && !isRegisteredView(key) ? key : ''
})

/** 选择组件后按 key 预填路由路径（已填则不覆盖） */
function onComponentChange(key: string): void {
  if (key && !form.path) form.path = `/${key}`
}

/** 权限点下拉：后端给的是平铺清单，这里按接口分组，并支持按 code / 说明 / 分组名搜索 */
const permissionGroups = computed(() => {
  const kw = permissionKeyword.value.trim().toLowerCase()
  const groups: Array<{ label: string; items: PermissionOption[] }> = []
  for (const item of permissionOptions.value) {
    if (kw && !`${item.code} ${item.summary} ${item.group}`.toLowerCase().includes(kw)) continue
    let group = groups.find((g) => g.label === item.group)
    if (!group) {
      group = { label: item.group, items: [] }
      groups.push(group)
    }
    group.items.push(item)
  }
  return groups
})

function onPermissionFilter(query: string): void {
  permissionKeyword.value = query
}

function onPermissionDropdown(visible: boolean): void {
  if (!visible) permissionKeyword.value = ''
}

/** 历史菜单的权限点可能不在接口清单里（页面级权限点），补一条确保编辑时不丢值 */
const stalePermission = computed(() => {
  const code = form.permission?.trim()
  if (!code) return ''
  return permissionOptions.value.some((item) => item.code === code) ? '' : code
})

async function load(): Promise<void> {
  loading.value = true
  try {
    const [tree, catalog] = await Promise.all([menuApi.tree(), menuApi.permissions()])
    rows.value = tree
    options.value = flatten(tree)
    permissionOptions.value = catalog.items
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
  if (form.type === 'menu' && !form.component?.trim()) {
    ElMessage.warning('请选择前端组件')
    return
  }
  saving.value = true
  try {
    const payload: MenuPayload = {
      name: form.name,
      parent_id: form.parent_id || null,
      type: form.type,
      path: form.path || undefined,
      component: form.type === 'menu' ? form.component?.trim() || null : null,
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
        <el-table-column label="路径" min-width="160">
          <template #default="{ row }"><span class="mono">{{ row.path || '—' }}</span></template>
        </el-table-column>
        <el-table-column label="前端组件" min-width="180">
          <template #default="{ row }">
            <template v-if="row.component">
              <span :class="{ 'cell-warn': !isRegisteredView(row.component) }">
                {{ viewLabel(row.component) || row.component }}
              </span>
              <el-tag
                v-if="!isRegisteredView(row.component)"
                size="small"
                type="warning"
                class="cell-tag"
              >
                未登记
              </el-tag>
            </template>
            <span v-else>—</span>
          </template>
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
        <el-form-item v-if="form.type === 'menu'" label="前端组件">
          <el-select
            v-model="form.component"
            filterable
            clearable
            placeholder="选择已登记的页面组件"
            style="width: 100%"
            @change="onComponentChange"
          >
            <el-option-group v-for="group in viewGroups" :key="group.label" :label="group.label">
              <el-option
                v-for="item in group.entries"
                :key="item.key"
                :label="item.label"
                :value="item.key"
              >
                <span>{{ item.label }}</span>
                <span class="option-key mono">{{ item.key }}</span>
              </el-option>
            </el-option-group>
            <el-option-group v-if="unregisteredComponent" label="未登记组件">
              <el-option
                :label="`${unregisteredComponent}（未登记）`"
                :value="unregisteredComponent"
              />
            </el-option-group>
          </el-select>
          <div class="form-hint">
            选项来自 <span class="mono">src/views/entry.ts</span>；未登记的组件会落到占位页。
          </div>
        </el-form-item>
        <el-form-item label="权限点">
          <el-select
            v-model="form.permission"
            filterable
            allow-create
            default-first-option
            clearable
            :fit-input-width="false"
            :filter-method="onPermissionFilter"
            placeholder="选择接口权限点，或输入新权限点后回车创建"
            style="width: 100%"
            @visible-change="onPermissionDropdown"
          >
            <el-option-group
              v-for="group in permissionGroups"
              :key="group.label"
              :label="group.label"
            >
              <el-option
                v-for="item in group.items"
                :key="item.code"
                :label="item.code"
                :value="item.code"
              >
                <span class="opt-row">
                  <span class="mono opt-code">{{ item.code }}</span>
                  <span class="opt-desc">{{ item.summary }}</span>
                </span>
              </el-option>
            </el-option-group>
            <el-option-group v-if="stalePermission && !permissionKeyword" label="当前值（接口未声明）">
              <el-option :label="stalePermission" :value="stalePermission" />
            </el-option-group>
          </el-select>
          <div class="form-hint">
            选项由后端扫描代码中所有接口的 <span class="mono">require_permissions</span> 生成
            （{{ permissionOptions.length }} 个），可同时按权限点、说明或模块名搜索；列表里没有时直接输入后回车即可新建。
          </div>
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
.option-key { float: right; margin-left: 16px; color: var(--tw-ink-soft); font-size: 11px; }
.opt-row { display: flex; align-items: center; gap: 8px; width: 100%; }
.opt-code { flex: 0 0 auto; }
.opt-desc {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  color: var(--tw-ink-soft);
  font-size: 11px;
  text-align: right;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.form-hint { margin-top: 6px; font-size: 11px; line-height: 1.6; color: var(--tw-ink-soft); }
.cell-warn { color: #b8730a; }
.cell-tag { margin-left: 6px; }
</style>
