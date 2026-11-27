<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import DeptTree from '@/components/DeptTree.vue'
import { deptApi, positionApi } from '@/api/org'
import type { DeptItem, PositionItem, PositionPayload } from '@/types/org'

interface TreeNode { value: string; label: string; children?: TreeNode[] }

const loading = ref(false)
const rows = ref<PositionItem[]>([])
const keyword = ref('')
const selectedDeptId = ref<string | null>(null)
const dialogVisible = ref(false)
const editingId = ref<string | null>(null)
const saving = ref(false)
const form = reactive<PositionPayload>({ name: '', code: '', dept_id: null, sort: 0 })
const deptTree = ref<TreeNode[]>([])

function toTreeNodes(items: DeptItem[]): TreeNode[] {
  return items.map((n) => ({
    value: n.id,
    label: n.name,
    children: n.children?.length ? toTreeNodes(n.children) : undefined,
  }))
}

async function load(): Promise<void> {
  loading.value = true
  try {
    rows.value = await positionApi.list(keyword.value.trim() || undefined, selectedDeptId.value ?? undefined)
  } finally {
    loading.value = false
  }
}

function onDeptChange(): void {
  keyword.value = ''
  void load()
}

function openCreate(): void {
  editingId.value = null
  Object.assign(form, { name: '', code: '', dept_id: selectedDeptId.value, sort: 0 })
  dialogVisible.value = true
}

function openEdit(row: PositionItem): void {
  editingId.value = row.id
  Object.assign(form, { name: row.name, code: row.code ?? '', dept_id: row.dept_id, sort: row.sort })
  dialogVisible.value = true
}

async function save(): Promise<void> {
  if (!form.name?.trim()) {
    ElMessage.warning('请填写岗位名称')
    return
  }
  if (!form.dept_id) {
    ElMessage.warning('请选择所属部门')
    return
  }
  saving.value = true
  try {
    const payload: PositionPayload = {
      name: form.name.trim(),
      dept_id: form.dept_id,
      code: form.code?.trim() || null,
      sort: form.sort ?? 0,
    }
    if (editingId.value) {
      await positionApi.update(editingId.value, payload)
    } else {
      await positionApi.create(payload)
    }
    ElMessage.success('保存成功')
    dialogVisible.value = false
    await load()
  } finally {
    saving.value = false
  }
}

async function remove(row: PositionItem): Promise<void> {
  try {
    await ElMessageBox.confirm(
      `确定删除岗位「${row.name}」吗？若仍有启用用户关联将被阻止。`,
      '删除岗位',
      { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' },
    )
  } catch {
    return
  }
  await positionApi.remove(row.id)
  ElMessage.success('岗位已删除')
  await load()
}

onMounted(() => {
  void load()
  void deptApi.tree().then((tree) => { deptTree.value = toTreeNodes(tree) })
})
</script>

<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h2>岗位管理</h2>
        <p class="sub">岗位归属部门，仅标识职务，不直接决定数据范围</p>
      </div>
      <el-button type="primary" :disabled="!selectedDeptId" @click="openCreate">新增岗位</el-button>
    </div>

    <div class="split-panel">
      <aside class="tree-side">
        <DeptTree v-model="selectedDeptId" count-type="position" @update:model-value="onDeptChange" />
      </aside>
      <section class="list-side">
        <div class="toolbar">
          <el-input
            v-model="keyword"
            placeholder="搜索岗位名称或编码"
            clearable
            style="width: 240px"
            @keyup.enter="keyword = keyword.trim(); load()"
          />
          <el-button @click="keyword = keyword.trim(); load()">查询</el-button>
          <div class="toolbar-spacer" />
          <span class="mono total-hint">TOTAL {{ rows.length }}</span>
        </div>

        <el-table :data="rows" v-loading="loading" border stripe>
          <el-table-column prop="name" label="岗位名称" min-width="160" />
          <el-table-column label="岗位编码" min-width="140">
            <template #default="{ row }"><span class="mono">{{ row.code || '—' }}</span></template>
          </el-table-column>
          <el-table-column label="所属部门" min-width="140">
            <template #default="{ row }">{{ row.dept_name || '—' }}</template>
          </el-table-column>
          <el-table-column label="启用用户" width="100" align="right">
            <template #default="{ row }"><span class="mono">{{ row.user_count }}</span></template>
          </el-table-column>
          <el-table-column prop="sort" label="排序" width="80" align="right" />
          <el-table-column label="状态" width="90">
            <template #default="{ row }">
              <span :class="['status-dot', row.status]" />
              {{ row.status === 'active' ? '启用' : '停用' }}
            </template>
          </el-table-column>
          <el-table-column label="操作" width="160" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
              <el-button link type="danger" @click="remove(row)">删除</el-button>
            </template>
          </el-table-column>
          <template #empty>
            <el-empty :description="selectedDeptId ? '该部门暂无岗位，点击右上角新增' : '请先在左侧选择部门'" />
          </template>
        </el-table>
      </section>
    </div>

    <el-dialog v-model="dialogVisible" :title="editingId ? '编辑岗位' : '新增岗位'" width="460px">
      <el-form label-position="top">
        <el-form-item label="岗位名称">
          <el-input v-model="form.name" maxlength="100" placeholder="如：团队负责人" />
        </el-form-item>
        <el-form-item label="所属部门">
          <el-tree-select
            v-model="form.dept_id"
            :data="deptTree"
            check-strictly
            placeholder="请选择部门"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="岗位编码">
          <el-input v-model="form.code" maxlength="50" placeholder="选填，租户内唯一" />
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
.split-panel { display: flex; gap: 0; background: #fff; border: 1px solid var(--tw-line); border-radius: 6px; min-height: 460px; }
.tree-side { width: 220px; flex-shrink: 0; padding: 14px; }
.list-side { flex: 1; min-width: 0; padding: 14px; }
.status-dot { display: inline-block; width: 6px; height: 6px; border-radius: 50%; margin-right: 6px; }
.status-dot.active { background: #2c7a52; }
.status-dot.disabled { background: #c8422e; }
.total-hint { color: var(--tw-ink-soft); font-size: 11px; }
</style>
