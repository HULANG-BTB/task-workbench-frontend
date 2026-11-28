<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import TreeTableLayout from '@/components/TreeTableLayout.vue'
import { menuApi } from '@/api/menu'
import { planApi } from '@/api/plan'
import { useAuthStore } from '@/stores/auth'
import { isRegisteredView, viewGroups, viewLabel } from '@/views/entry'
import type { MenuItem, MenuPayload } from '@/types/menu'
import type { AvailableFeature, RecyclableMenu } from '@/types/plan'
import { formatDateTime } from '@/utils/format'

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
const availableFeatures = ref<AvailableFeature[]>([])
const featureDialogVisible = ref(false)
const recyclableVisible = ref(false)
const recyclableRows = ref<RecyclableMenu[]>([])
const dialogVisible = ref(false)
const editingId = ref<string | null>(null)
const saving = ref(false)
const isFeatureMenu = ref(false)
const sourceFeature = ref('')
const form = reactive<MenuPayload & { url?: string }>({
  name: '', parent_id: null, type: 'menu', path: '', component: '',
  url: '', icon: '', permission: '', sort: 0, visible: true,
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

function onComponentChange(key: string): void {
  if (key && !form.path) form.path = `/${key}`
}

async function load(): Promise<void> {
  loading.value = true
  try {
    const tree = await menuApi.tree()
    rows.value = tree
    options.value = flatten(tree)
    if (canCreate.value) {
      availableFeatures.value = (await planApi.availableFeatures()).items
    }
  } finally {
    loading.value = false
  }
}

function openCreate(parentId: string | null = null): void {
  editingId.value = null
  isFeatureMenu.value = false
  sourceFeature.value = ''
  Object.assign(form, {
    name: '', parent_id: parentId, type: 'menu', path: '', component: '',
    url: '', icon: '', permission: '', sort: 0, visible: true,
  })
  dialogVisible.value = true
}

function openEdit(row: MenuItem): void {
  editingId.value = row.id
  isFeatureMenu.value = Boolean(row.feature_code)
  sourceFeature.value = row.feature_code || ''
  Object.assign(form, {
    name: row.name,
    parent_id: row.parent_id,
    type: row.type === 'link' ? 'link' : row.type,
    path: row.path ?? '',
    component: row.component ?? '',
    url: (row as unknown as { url?: string }).url ?? '',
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
  if (!isFeatureMenu.value && form.type === 'menu' && !form.component?.trim()) {
    ElMessage.warning('站内菜单请选择已登记的页面组件，或使用「外链」类型')
    return
  }
  if (form.type === 'link' && !form.url?.trim()) {
    ElMessage.warning('外链菜单必须填写 URL')
    return
  }
  saving.value = true
  try {
    const payload: MenuPayload = {
      name: form.name,
      parent_id: form.parent_id || null,
      type: form.type,
      path: form.path || undefined,
      component: isFeatureMenu.value ? undefined : (form.type === 'menu' ? form.component?.trim() : undefined),
      icon: form.icon || undefined,
      sort: form.sort ?? 0,
      visible: form.visible ?? true,
      status: form.status,
    } as MenuPayload
    // 外链地址单独带上（类型定义兼容旧字段）
    Object.assign(payload, { url: form.type === 'link' ? form.url?.trim() : undefined })
    // 编辑时不传 component / permission，后端一律拒绝修改
    if (editingId.value) {
      delete payload.component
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

async function addFromFeature(code: string): Promise<void> {
  const result = await planApi.createFromFeature(code)
  ElMessage.success(result.message || '功能菜单已同步')
  featureDialogVisible.value = false
  await load()
}

async function openRecyclable(): Promise<void> {
  recyclableRows.value = (await planApi.recyclableMenus()).items
  recyclableVisible.value = true
}

async function restore(row: RecyclableMenu): Promise<void> {
  await planApi.restoreMenu(row.id)
  ElMessage.success('菜单已恢复')
  recyclableRows.value = (await planApi.recyclableMenus()).items
  await load()
}

async function remove(row: MenuItem): Promise<void> {
  try {
    await ElMessageBox.confirm(`确认删除菜单「${row.name}」？功能菜单删除后将进入可恢复列表。`, '删除菜单', {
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
      <template #toolbar>
        <el-button v-if="canCreate" type="primary" @click="openCreate()">新增顶级菜单</el-button>
        <el-button v-if="canCreate" @click="featureDialogVisible = true">从功能添加</el-button>
        <el-button v-if="canCreate" @click="openRecyclable">恢复已删除</el-button>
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
          <el-table-column prop="name" label="名称" min-width="190" />
          <el-table-column label="类型" width="100">
            <template #default="{ row }">
              <el-tag size="small" :type="row.type === 'button' ? 'warning' : row.type === 'directory' ? 'info' : row.type === 'link' ? 'success' : 'primary'">
                {{ row.type === 'button' ? '按钮' : row.type === 'directory' ? '目录' : row.type === 'link' ? '外链' : '菜单' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="路径 / 外链" min-width="180">
            <template #default="{ row }">
              <span class="mono">{{ (row as any).url || row.path || '—' }}</span>
            </template>
          </el-table-column>
          <el-table-column label="来源功能" min-width="140">
            <template #default="{ row }">
              <el-tag v-if="row.feature_code" size="small" type="info">{{ row.feature_code }}</el-tag>
              <span v-else class="muted">自定义</span>
            </template>
          </el-table-column>
          <el-table-column label="套餐状态" width="110">
            <template #default="{ row }">
              <span :class="['plan-state', row.plan_state || 'active']">
                {{ (row.plan_state || 'active') === 'active' ? '可用' : '已挂起' }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="前端组件" min-width="160">
            <template #default="{ row }">
              <span v-if="row.component" :class="{ 'cell-warn': !isRegisteredView(row.component) }">
                {{ viewLabel(row.component) || row.component }}
              </span>
              <span v-else class="muted">—</span>
            </template>
          </el-table-column>
          <el-table-column label="权限点" min-width="170">
            <template #default="{ row }"><span class="mono">{{ row.permission || '—' }}</span></template>
          </el-table-column>
          <el-table-column prop="sort" label="排序" width="80" />
          <el-table-column v-if="canRowAction" label="操作" width="190" fixed="right">
            <template #default="{ row }">
              <el-button v-if="canCreate && row.type !== 'button'" link type="primary" @click="openCreate(row.id)">新增子项</el-button>
              <el-button v-if="canUpdate" link type="primary" @click="openEdit(row)">编辑</el-button>
              <el-button v-if="canDelete" link type="danger" @click="remove(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </template>
    </TreeTableLayout>

    <el-dialog v-model="featureDialogVisible" title="从功能添加菜单" width="560px">
      <div v-if="!availableFeatures.length" class="muted">当前套餐没有可添加的已发布功能。</div>
      <div v-for="item in availableFeatures" :key="item.code" class="feature-row">
        <div>
          <div class="feature-name">{{ item.name }} <span class="mono feature-code">{{ item.code }}</span></div>
          <div class="muted">{{ item.category || '基础能力' }} · {{ item.default_menu.length }} 个模板节点</div>
        </div>
        <el-button size="small" type="primary" @click="addFromFeature(item.code)">添加 / 恢复</el-button>
      </div>
      <template #footer>
        <el-button @click="featureDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="recyclableVisible" title="已删除的功能菜单" width="720px">
      <div v-if="!recyclableRows.length" class="muted">没有可恢复的菜单。</div>
      <el-table :data="recyclableRows" border size="small">
        <el-table-column prop="name" label="菜单名称" min-width="160" />
        <el-table-column prop="feature_code" label="来源功能" min-width="140" />
        <el-table-column label="删除时间" min-width="180">
          <template #default="{ row }">{{ formatDateTime(row.deleted_at) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="100">
          <template #default="{ row }">
            <el-button link type="primary" @click="restore(row)">恢复</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>

    <el-dialog v-model="dialogVisible" :title="editingId ? '编辑菜单' : '新增菜单'" width="560px">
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
          <el-radio-group v-model="form.type" :disabled="isFeatureMenu">
            <el-radio value="directory">目录</el-radio>
            <el-radio value="menu">菜单</el-radio>
            <el-radio value="link">外链</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-if="form.type !== 'link'" label="路由路径">
          <el-input v-model="form.path" placeholder="/system/user" />
        </el-form-item>
        <el-form-item v-if="form.type === 'link'" label="外链 URL">
          <el-input v-model="form.url" placeholder="https://example.com" />
          <div class="form-hint">外链在新窗口打开，不做域名白名单校验。</div>
        </el-form-item>
        <el-form-item v-if="!isFeatureMenu && form.type === 'menu'" label="前端组件">
          <el-select
            v-model="form.component"
            filterable
            clearable
            placeholder="选择已登记的页面组件"
            style="width: 100%"
            @change="onComponentChange"
          >
            <el-option-group v-for="group in viewGroups" :key="group.label" :label="group.label">
              <el-option v-for="item in group.entries" :key="item.key" :label="item.label" :value="item.key">
                <span>{{ item.label }}</span>
                <span class="option-key mono">{{ item.key }}</span>
              </el-option>
            </el-option-group>
            <el-option-group v-if="unregisteredComponent" label="未登记组件">
              <el-option :label="`${unregisteredComponent}（未登记）`" :value="unregisteredComponent" />
            </el-option-group>
          </el-select>
        </el-form-item>
        <el-form-item v-if="isFeatureMenu" label="来源功能">
          <el-input :model-value="sourceFeature || '功能菜单'" disabled />
          <div class="form-hint">功能菜单的组件与权限点由平台功能模板写入，租户不可修改。</div>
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
.muted { color: #8a97a6; font-size: 11px; }
.option-key { float: right; margin-left: 16px; color: var(--tw-ink-soft); font-size: 11px; }
.form-hint { margin-top: 6px; font-size: 11px; line-height: 1.6; color: var(--tw-ink-soft); }
.cell-warn { color: #b8730a; }
.plan-state.active { color: #2c7a52; }
.plan-state.suspended { color: #b8730a; }
.feature-row {
  display: flex; align-items: center; justify-content: space-between;
  padding: 12px 0; border-bottom: 1px solid var(--tw-line);
}
.feature-name { font-size: 13px; font-weight: 600; }
.feature-code { font-size: 11px; color: var(--tw-ink-soft); font-weight: 400; }
</style>
