<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import TreeTableLayout from '@/components/TreeTableLayout.vue'
import { planApi } from '@/api/plan'
import { useAuthStore } from '@/stores/auth'
import type { FeatureItem, FeaturePayload } from '@/types/plan'
import { isRegisteredView, viewLabel } from '@/views/entry'

const auth = useAuthStore()
const canCreate = computed(() => auth.hasPermission('platform:feature:create'))
const canUpdate = computed(() => auth.hasPermission('platform:feature:create'))
const canPublish = computed(() => auth.hasPermission('platform:feature:publish'))
const canRowAction = computed(() => canUpdate.value || canPublish.value)

const loading = ref(false)
const rows = ref<FeatureItem[]>([])
const keyword = ref('')
const statusFilter = ref('')
const dialogVisible = ref(false)
const editingId = ref<string | null>(null)
const saving = ref(false)
const form = reactive<FeaturePayload>({
  code: '', name: '', category: '', description: '',
  default_menu: [], permission_codes: [],
})
const defaultMenuText = ref('[]')
const permissionText = ref('')

const statusLabel: Record<string, string> = {
  draft: '草稿', active: '已发布', disabled: '已下架',
}

async function load(): Promise<void> {
  loading.value = true
  try {
    const data = await planApi.listFeatures({
      keyword: keyword.value || undefined,
      status: statusFilter.value || undefined,
    })
    rows.value = data.items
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
  defaultMenuText.value = '[]'
  permissionText.value = ''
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
  defaultMenuText.value = JSON.stringify(form.default_menu, null, 2)
  permissionText.value = (form.permission_codes || []).join('\n')
  dialogVisible.value = true
}

async function save(): Promise<void> {
  if (!form.name || (!editingId.value && !form.code)) {
    ElMessage.warning('请填写功能名称与编码')
    return
  }
  try {
    form.default_menu = JSON.parse(defaultMenuText.value)
    form.permission_codes = permissionText.value
      .split('\n').map((item) => item.trim()).filter(Boolean)
  } catch {
    ElMessage.error('默认菜单必须是合法 JSON 数组')
    return
  }
  saving.value = true
  try {
    if (editingId.value) {
      await planApi.updateFeature(editingId.value, form)
    } else {
      await planApi.createFeature(form)
    }
    ElMessage.success('保存成功，功能默认为草稿状态')
    dialogVisible.value = false
    await load()
  } finally {
    saving.value = false
  }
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
function countNodes(nodes: Array<Record<string, unknown>>): number {
  return nodes.reduce((sum, node) => {
    const children = Array.isArray(node.children) ? (node.children as Array<Record<string, unknown>>) : []
    return sum + 1 + countNodes(children)
  }, 0)
}

/** 检查模板里的 component 是否已在登记表中 */
function templateIssues(nodes: Array<Record<string, unknown>>): string[] {
  const issues: string[] = []
  const walk = (list: Array<Record<string, unknown>>) => {
    for (const node of list) {
      const component = typeof node.component === 'string' ? node.component : ''
      if (component && !isRegisteredView(component)) {
        issues.push(`${String(node.name ?? node.key ?? '')} → ${component}`)
      }
      const children = Array.isArray(node.children) ? (node.children as Array<Record<string, unknown>>) : []
      walk(children)
    }
  }
  walk(nodes)
  return issues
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

    <el-dialog v-model="dialogVisible" :title="editingId ? '编辑功能' : '新增功能'" width="760px">
      <el-form label-position="top">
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
          <el-input v-model="form.description" type="textarea" :rows="2" />
        </el-form-item>
        <el-form-item label="权限点（每行一个，需与接口 require_permissions 一致）">
          <el-input v-model="permissionText" type="textarea" :rows="4" />
        </el-form-item>
        <el-form-item label="默认菜单模板（JSON 数组）">
          <el-input v-model="defaultMenuText" type="textarea" :rows="12" class="mono json-input" />
          <div class="form-hint">
            节点字段：key（稳定标识）、name、type（directory/menu/button）、path、component、permission、icon、sort、children。
            <template v-if="form.default_menu?.length">
              未登记组件：
              <span v-if="templateIssues(form.default_menu).length" class="warn">
                {{ templateIssues(form.default_menu).join('；') }}
              </span>
              <span v-else>无（{{ viewLabel(form.default_menu[0]?.component as string) || '已核对' }}）</span>
            </template>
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
.json-input :deep(textarea) { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; }
.warn { color: #b8730a; }
</style>
