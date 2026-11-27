<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import TreeTableLayout from '@/components/TreeTableLayout.vue'
import { deptApi } from '@/api/org'
import { userApi } from '@/api/user'
import { useAuthStore } from '@/stores/auth'
import type { DeptItem, DeptPayload } from '@/types/org'
import type { UserItem } from '@/types/user'

const auth = useAuthStore()
const canCreate = computed(() => auth.hasPermission('system:dept:create'))
const canUpdate = computed(() => auth.hasPermission('system:dept:update'))
const canDelete = computed(() => auth.hasPermission('system:dept:delete'))
const canRowAction = computed(() =>
  auth.hasAnyPermission('system:dept:create', 'system:dept:update', 'system:dept:delete'),
)

interface TreeNode {
  value: string
  label: string
  children?: TreeNode[]
}

const loading = ref(false)
const rows = ref<DeptItem[]>([])
const filterText = ref('')
const treeOptions = ref<TreeNode[]>([])
const userOptions = ref<UserItem[]>([])
const dialogVisible = ref(false)
const editingId = ref<string | null>(null)
const saving = ref(false)
const form = reactive<DeptPayload>({
  name: '', parent_id: null, leader_id: null, sort: 0,
})

function filterTree(items: DeptItem[], keyword: string): DeptItem[] {
  if (!keyword) return items
  return items.reduce<DeptItem[]>((acc, item) => {
    const children = item.children?.length ? filterTree(item.children, keyword) : []
    if (item.name.includes(keyword) || children.length) {
      acc.push({ ...item, children })
    }
    return acc
  }, [])
}

function countAll(items: DeptItem[]): number {
  return items.reduce((sum, item) => sum + 1 + countAll(item.children ?? []), 0)
}

const filteredRows = computed<DeptItem[]>(() => filterTree(rows.value, filterText.value.trim()))
const totalCount = computed(() => countAll(rows.value))

function toTreeNodes(items: DeptItem[]): TreeNode[] {
  return items.map((item) => ({
    value: item.id,
    label: item.name,
    children: item.children?.length ? toTreeNodes(item.children) : undefined,
  }))
}

async function load(): Promise<void> {
  loading.value = true
  try {
    const tree = await deptApi.tree()
    rows.value = tree
    treeOptions.value = [{ value: '', label: '无（顶级部门）' }, ...toTreeNodes(tree)]
  } finally {
    loading.value = false
  }
}

async function loadUsers(): Promise<void> {
  try {
    const data = await userApi.list({ page: 1, size: 200 })
    userOptions.value = data.items
  } catch {
    userOptions.value = []
  }
}

function excludeSubtree(items: DeptItem[], id: string): DeptItem[] {
  return items
    .filter((item) => item.id !== id)
    .map((item) => ({ ...item, children: item.children ? excludeSubtree(item.children, id) : [] }))
}

function openCreate(parentId: string | null = null): void {
  editingId.value = null
  Object.assign(form, { name: '', parent_id: parentId, leader_id: null, sort: 0 })
  treeOptions.value = [{ value: '', label: '无（顶级部门）' }, ...toTreeNodes(rows.value)]
  dialogVisible.value = true
}

function openEdit(row: DeptItem): void {
  editingId.value = row.id
  Object.assign(form, {
    name: row.name,
    parent_id: row.parent_id ?? '',
    leader_id: row.leader_id ?? '',
    sort: row.sort,
  })
  treeOptions.value = [
    { value: '', label: '无（顶级部门）' },
    ...toTreeNodes(excludeSubtree(rows.value, row.id)),
  ]
  dialogVisible.value = true
}

async function save(): Promise<void> {
  if (!form.name?.trim()) {
    ElMessage.warning('请填写部门名称')
    return
  }
  saving.value = true
  try {
    const payload: DeptPayload = {
      name: form.name.trim(),
      parent_id: form.parent_id || null,
      leader_id: form.leader_id || null,
      sort: form.sort ?? 0,
    }
    if (editingId.value) {
      await deptApi.update(editingId.value, payload)
    } else {
      await deptApi.create(payload)
    }
    ElMessage.success('保存成功')
    dialogVisible.value = false
    await load()
  } finally {
    saving.value = false
  }
}

async function remove(row: DeptItem): Promise<void> {
  try {
    await ElMessageBox.confirm(
      `确定删除部门「${row.name}」吗？若存在子部门或启用用户将被阻止。`,
      '删除部门',
      { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' },
    )
  } catch {
    return
  }
  await deptApi.remove(row.id)
  ElMessage.success('部门已删除')
  await load()
}

onMounted(() => {
  void load()
  void loadUsers()
})
</script>

<template>
  <div class="page">
    <TreeTableLayout>
      <template #search>
        <el-input
          v-model="filterText"
          placeholder="搜索部门名称"
          clearable
          style="width: 240px"
        />
        <div class="toolbar-spacer" />
        <span class="mono total-hint">TOTAL {{ totalCount }}</span>
      </template>
      <template v-if="canCreate" #toolbar>
        <el-button type="primary" @click="openCreate()">新增部门</el-button>
      </template>

      <template #table="{ height }">
        <el-table
          :data="filteredRows"
          v-loading="loading"
          row-key="id"
          border
          stripe
          :height="height"
          :tree-props="{ children: 'children' }"
          default-expand-all
        >
        <el-table-column prop="name" label="部门名称" min-width="220" />
        <el-table-column label="负责人" min-width="120">
          <template #default="{ row }">{{ row.leader_name || '—' }}</template>
        </el-table-column>
        <el-table-column label="启用用户" width="100" align="right">
          <template #default="{ row }"><span class="mono">{{ row.user_count }}</span></template>
        </el-table-column>
        <el-table-column label="岗位数" width="90" align="right">
          <template #default="{ row }"><span class="mono">{{ row.position_count }}</span></template>
        </el-table-column>
        <el-table-column prop="sort" label="排序" width="80" align="right" />
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <span :class="['status-dot', row.status]" />
            {{ row.status === 'active' ? '启用' : '停用' }}
          </template>
        </el-table-column>
        <el-table-column v-if="canRowAction" label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button v-if="canCreate" link type="primary" @click="openCreate(row.id)">新增下级</el-button>
            <el-button v-if="canUpdate" link type="primary" @click="openEdit(row)">编辑</el-button>
            <el-button v-if="canDelete" link type="danger" @click="remove(row)">删除</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无部门" />
        </template>
        </el-table>
      </template>
    </TreeTableLayout>

    <el-dialog v-model="dialogVisible" :title="editingId ? '编辑部门' : '新增部门'" width="500px">
      <el-form label-position="top">
        <el-form-item label="部门名称">
          <el-input v-model="form.name" maxlength="100" placeholder="如：研发中心" />
        </el-form-item>
        <el-form-item label="上级部门">
          <el-tree-select
            v-model="form.parent_id"
            :data="treeOptions"
            check-strictly
            clearable
            placeholder="不选则为顶级部门"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="部门负责人">
          <el-select
            v-model="form.leader_id"
            clearable
            filterable
            placeholder="可选"
            style="width: 100%"
          >
            <el-option
              v-for="user in userOptions"
              :key="user.id"
              :label="`${user.real_name} (${user.username})`"
              :value="user.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sort" :min="0" :max="9999" />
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
