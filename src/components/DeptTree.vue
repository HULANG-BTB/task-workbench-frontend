<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { deptApi } from '@/api/org'
import type { DeptItem } from '@/types/org'

const props = defineProps<{
  modelValue: string | null
  countType?: 'user' | 'position'
}>()
const emit = defineEmits<{
  'update:modelValue': [value: string | null]
}>()

interface TreeNode extends DeptItem {
  label: string
  children?: TreeNode[]
}

interface TreeStoreNode {
  expanded: boolean
  childNodes: TreeStoreNode[]
}

interface TreeInstance {
  filter: (value: string) => void
  setCurrentKey: (key: string | null) => void
  store?: { root?: { childNodes: TreeStoreNode[] } }
}

const loading = ref(false)
const tree = ref<DeptItem[]>([])
const filterText = ref('')
const expandedKeys = ref<string[]>([])
const allExpanded = ref(true)
const treeRef = ref<TreeInstance | null>(null)

const treeProps = { label: 'label', children: 'children' } as const

function label(node: DeptItem): string {
  const count = props.countType === 'user' ? node.user_count : node.position_count
  return `${node.name} (${count})`
}

function toTreeNodes(items: DeptItem[]): TreeNode[] {
  return items.map((item) => ({
    ...item,
    label: label(item),
    children: item.children?.length ? toTreeNodes(item.children) : [],
  }))
}

const nodes = computed<TreeNode[]>(() => toTreeNodes(tree.value))

function branchKeys(items: DeptItem[]): string[] {
  return items.flatMap((item) =>
    item.children?.length ? [item.id, ...branchKeys(item.children)] : []
  )
}

function filterNode(value: string, data: DeptItem): boolean {
  return !value || data.name.includes(value)
}

watch(filterText, (value) => treeRef.value?.filter(value))

async function load(): Promise<void> {
  loading.value = true
  try {
    const data = await deptApi.tree()
    // 异步加载后显式设置展开键，避免树的初始状态丢失。
    expandedKeys.value = branchKeys(data)
    allExpanded.value = true
    tree.value = data
    await nextTick()
    if (props.modelValue) treeRef.value?.setCurrentKey(props.modelValue)
  } finally {
    loading.value = false
  }
}

function selectNode(data: DeptItem): void {
  emit('update:modelValue', data.id)
}

function selectAll(): void {
  treeRef.value?.setCurrentKey(null)
  emit('update:modelValue', null)
}

function walkNodes(list: TreeStoreNode[], expand: boolean): void {
  for (const node of list) {
    if (node.childNodes?.length) {
      node.expanded = expand
      walkNodes(node.childNodes, expand)
    }
  }
}

function toggleExpand(): void {
  allExpanded.value = !allExpanded.value
  const roots = treeRef.value?.store?.root?.childNodes
  if (roots?.length) walkNodes(roots, allExpanded.value)
}

onMounted(() => { void load() })
defineExpose({ refresh: load })
</script>

<template>
  <div class="dept-tree" v-loading="loading">
    <div class="tree-head">
      <span class="tree-title">部门</span>
      <div class="tree-actions">
        <button class="tree-reset" type="button" @click="toggleExpand">
          {{ allExpanded ? '收起' : '展开' }}
        </button>
        <button class="tree-reset" type="button" @click="selectAll">全部</button>
      </div>
    </div>
    <el-input v-model="filterText" placeholder="筛选部门" clearable size="small" class="tree-filter" />
    <el-tree
      ref="treeRef"
      :data="nodes"
      node-key="id"
      :props="treeProps"
      :filter-node-method="filterNode"
      highlight-current
      :current-node-key="modelValue ?? undefined"
      :default-expanded-keys="expandedKeys"
      :expand-on-click-node="true"
      :auto-expand-parent="true"
      @node-click="selectNode"
    />
  </div>
</template>

<style scoped>
.dept-tree {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  border-right: 1px solid var(--tw-line);
  padding-right: 12px;
  box-sizing: border-box;
  overflow: hidden;
}
.tree-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.tree-title { font-size: 13px; font-weight: 600; }
.tree-actions { display: flex; gap: 2px; }
.tree-reset {
  border: none;
  background: transparent;
  color: var(--tw-accent, #2f5d8c);
  font-size: 12px;
  cursor: pointer;
  padding: 2px 5px;
}
.tree-reset:hover { text-decoration: underline; }
.tree-filter { margin-bottom: 8px; }
:deep(.el-tree) { flex: 1; overflow: auto; background: transparent; }
:deep(.el-tree-node__content) { height: 30px; font-size: 12px; }
:deep(.el-tree-node__expand-icon) { font-size: 14px; padding: 4px; }
</style>
