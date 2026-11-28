<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import TreeTableLayout from '@/components/TreeTableLayout.vue'
import FeatureMenuEditor from '@/components/FeatureMenuEditor.vue'
import { planApi } from '@/api/plan'
import { useAuthStore } from '@/stores/auth'
import type { FeatureItem, FeaturePayload, MenuTemplateNode, PermissionOption } from '@/types/plan'

interface EditorHandle { validate: () => string[] }

const auth = useAuthStore()
const canCreate = computed(() => auth.hasPermission('platform:feature:create'))
const canUpdate = computed(() => auth.hasPermission('platform:feature:create'))
const canPublish = computed(() => auth.hasPermission('platform:feature:publish'))
const canRowAction = computed(() => canUpdate.value || canPublish.value)

const loading = ref(false)
const rows = ref<FeatureItem[]>([])
const keyword = ref('')
const statusFilter = ref('')
const permissionOptions = ref<PermissionOption[]>([])
const dialogVisible = ref(false)
const editingId = ref<string | null>(null)
const saving = ref(false)
const menuEditor = ref<EditorHandle | null>(null)
const form = reactive<FeaturePayload & { default_menu: MenuTemplateNode[]; permission_codes: string[] }>({
  code: '', name: '', category: '', description: '',
  default_menu: [], permission_codes: [],
})

const statusLabel: Record<string, string> = {
  draft: '草稿', active: '已发布', disabled: '已下架',
}

const groupedPermissions = computed(() => {
  const map = new Map<string, PermissionOption[]>()
  for (const item of permissionOptions.value) {
    const list = map.get(item.group) || []
    list.push(item)
    map.set(item.group, list)
  }
  // 历史遗留权限点：代码里已删除但功能仍在用，保留为可选项避免编辑时丢值
  const known = new Set(permissionOptions.value.map((item) => item.code))
  const stale = (form.permission_codes || [])
    .filter((code) => !known.has(code))
    .map((code) => ({ code, group: '历史权限点', summary: '代码中已不存在，建议清理', apis: [] }))
  if (stale.length) map.set('历史权限点', stale)
  return Array.from(map, ([label, items]) => ({ label, items }))
})

async function load(): Promise<void> {
  loading.value = true
  try {
    const [data, catalog] = await Promise.all([
      planApi.listFeatures({
        keyword: keyword.value || undefined,
        status: statusFilter.value || undefined,
      }),
      permissionOptions.value.length
        ? Promise.resolve(null)
        : planApi.permissionOptions().catch(() => null),
    ])
    rows.value = data.items
    if (catalog) permissionOptions.value = catalog.items
  } finally {
    loading.value = false
  }
}

function openCreate(): void {
  editingId.value = null
  Object.assign(form, {
    code: '', name: '', category: '', description: '',
    default_menu: [], permission_codes: [],
  })
  dialogVisible.value = true
}

function openEdit(row: FeatureItem): void {
  editingId.value = row.id
  Object.assign(form, {
    code: row.code, name: row.name, category: row.category ?? '',
    description: row.description ?? '',
    default_menu: JSON.parse(JSON.stringify(row.default_menu || [])),
    permission_codes: [...(row.permission_codes || [])],
  })
  dialogVisible.value = true
}

async function save(): Promise<void> {
  if (!form.name || (!editingId.value && !form.code)) {
    ElMessage.warning('请填写功能名称与编码')
    return
  }
  const errors = menuEditor.value?.validate() || []
  if (errors.length) {
    ElMessage.warning(`菜单模板配置有误：${errors.slice(0, 3).join('；')}${errors.length > 3 ? '…' : ''}`)
    return
  }
  saving.value = true
  try {
    const payload: FeaturePayload = {
      ...form,
      default_menu: (form.default_menu || []).map((node) => stripEmpty(node)),
      permission_codes: [...new Set((form.permission_codes || []).filter(Boolean))],
    }
    if (editingId.value) {
      await planApi.updateFeature(editingId.value, payload)
    } else {
      await planApi.createFeature(payload)
    }
    ElMessage.success('保存成功，功能默认为草稿状态')
    dialogVisible.value = false
    await load()
  } finally {
    saving.value = false
  }
}

/** 去掉空字符串字段，避免模板里堆一层 null/"" 干扰对账 */
function stripEmpty(node: MenuTemplateNode): MenuTemplateNode {
  const result: MenuTemplateNode = {
    key: node.key.trim(),
    name: node.name.trim(),
    type: node.type,
    sort: Number(node.sort) || 0,
  }
  for (const field of ['path', 'component', 'url', 'icon', 'permission', 'parent_key'] as const) {
    const value = node[field]
    if (typeof value === 'string' && value.trim()) result[field] = value.trim()
  }
  if (node.children?.length) result.children = node.children.map(stripEmpty)
  return result
}

async function publish(row: FeatureItem, next: FeatureItem['status']): Promise<void> {
  const action = next === 'active' ? '发布' : next === 'disabled' ? '下架' : '转为草稿'
  try {
    await ElMessageBox.confirm(
      `${action}功能「${row.name}」后，将立即对订阅它的租户执行菜单对账。确认继续？`,
      `${action}功能`,
      { type: 'warning' },
    )
  } catch {
    return
  }
  await planApi.publishFeature(row.id, next)
  ElMessage.success(`功能已${action}`)
  await load()
}

/** 统计模板内节点数，便于平台管理员检查模板是否配好 */
function countNodes(nodes: MenuTemplateNode[]): number {
  return nodes.reduce((sum, node) => sum + 1 + countNodes(node.children || []), 0)
}

onMounted(load)
</script>

<template>
  <div class="page">
    <TreeTableLayout>
      <template #search>
        <el-input
          v-model="keyword"
          placeholder="搜索功能名称 / 编码"
          clearable
          style="width: 240px"
          @keyup.enter="load()"
        />
        <el-select v-model="statusFilter" placeholder="状态" clearable style="width: 140px">
          <el-option label="草稿" value="draft" />
          <el-option label="已发布" value="active" />
          <el-option label="已下架" value="disabled" />
        </el-select>
        <el-button @click="load()">查询</el-button>
        <div class="toolbar-spacer" />
        <span class="mono total-hint">TOTAL {{ rows.length }}</span>
      </template>
      <template #toolbar>
        <el-button v-if="canCreate" type="primary" @click="openCreate">新增功能</el-button>
      </template>

      <template #table="{ height }">
        <el-table :data="rows" v-loading="loading" border stripe :height="height">
          <el-table-column prop="name" label="功能名称" min-width="150" />
          <el-table-column prop="code" label="编码" min-width="140">
            <template #default="{ row }"><span class="mono">{{ row.code }}</span></template>
          </el-table-column>
          <el-table-column prop="category" label="分类" min-width="120">
            <template #default="{ row }">{{ row.category || '—' }}</template>
          </el-table-column>
          <el-table-column label="默认菜单" width="110">
            <template #default="{ row }">
              <span class="mono">{{ countNodes(row.default_menu || []) }} 节点</span>
            </template>
          </el-table-column>
          <el-table-column label="权限点" min-width="200">
            <template #default="{ row }">
              <el-tag v-for="code in (row.permission_codes || []).slice(0, 3)" :key="code" size="small" class="perm-tag">
                {{ code }}
              </el-tag>
              <span v-if="(row.permission_codes || []).length > 3" class="muted">
                +{{ row.permission_codes.length - 3 }}
              </span>
              <span v-if="!(row.permission_codes || []).length">—</span>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="100">
            <template #default="{ row }">
              <el-tag size="small" :type="row.status === 'active' ? 'success' : row.status === 'draft' ? 'info' : 'warning'">
                {{ statusLabel[row.status] || row.status }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column v-if="canRowAction" label="操作" width="220" fixed="right">
            <template #default="{ row }">
              <el-button v-if="canUpdate" link type="primary" @click="openEdit(row)">编辑</el-button>
              <el-button v-if="canPublish && row.status !== 'active'" link type="success" @click="publish(row, 'active')">发布</el-button>
              <el-button v-if="canPublish && row.status === 'active'" link type="warning" @click="publish(row, 'disabled')">下架</el-button>
            </template>
          </el-table-column>
        </el-table>
      </template>
    </TreeTableLayout>

    <el-dialog v-model="dialogVisible" :title="editingId ? '编辑功能' : '新增功能'" width="960px" top="4vh">
      <el-form label-position="top">
        <div class="form-grid">
          <el-form-item label="功能名称">
            <el-input v-model="form.name" maxlength="100" />
          </el-form-item>
          <el-form-item label="功能编码">
            <el-input v-model="form.code" :disabled="!!editingId" maxlength="64" placeholder="小写字母、数字、下划线、短横线" />
          </el-form-item>
          <el-form-item label="分类">
            <el-input v-model="form.category" maxlength="50" />
          </el-form-item>
          <el-form-item label="说明">
            <el-input v-model="form.description" maxlength="200" />
          </el-form-item>
        </div>

        <el-form-item label="权限点（可多选，支持新建代码中尚未声明的权限点）">
          <el-select
            v-model="form.permission_codes"
            multiple
            filterable
            allow-create
            default-first-option
            style="width: 100%"
            placeholder="选择或输入权限点，如 system:xxx:list"
          >
            <el-option-group v-for="group in groupedPermissions" :key="group.label" :label="group.label">
              <el-option
                v-for="item in group.items"
                :key="item.code"
                :label="`${item.code} · ${item.summary}`"
                :value="item.code"
              />
            </el-option-group>
          </el-select>
          <div class="form-hint">清单来自后端接口的 require_permissions 声明；新建权限点需同步到接口才会真正生效。</div>
        </el-form-item>

        <el-form-item label="默认菜单模板（可视化配置，发布后按模板为租户生成菜单）">
          <FeatureMenuEditor
            ref="menuEditor"
            :nodes="form.default_menu"
            :permissions="permissionOptions"
          />
          <div class="form-hint">
            节点标识 key 是对账稳定标识，保存后不要随意修改；component 只能选已登记页面；目录可挂按钮，页面可挂按钮子节点。
          </div>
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
.perm-tag { margin: 0 4px 4px 0; }
.muted { color: var(--tw-ink-soft); font-size: 11px; }
.form-hint { margin-top: 6px; font-size: 11px; line-height: 1.6; color: var(--tw-ink-soft); }
.form-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0 16px; }
</style>
