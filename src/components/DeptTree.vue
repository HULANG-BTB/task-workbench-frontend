<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { deptApi } from '@/api/org'
import type { DeptItem } from '@/types/org'

const props = defineProps<{
  modelValue: string | null
  countType?: 'user' | 'position'
}>()
const emit = defineEmits<{
  'update:modelValue': [value: string | null]
}>()

const loading = ref(false)
const tree = ref<DeptItem[]>([])
const filterText = ref('')
const treeRef = ref<{ filter: (value: string) => void; setCurrentKey: (key: string | null) => void } | null>(null)

function label(node: DeptItem): string {
  const count = props.countType === 'user' ? node.user_count : node.position_count
  return `${node.name} (${count})`
}

const nodes = computed(() => tree.value.map((n) => ({ ...n, label: label(n) })))

watch(filterText, (value) => treeRef.value?.filter(value))

async function load(): Promise<void> {
  loading.value = true
  try {
    tree.value = await deptApi.tree()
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

onMounted(() => { void load() })
defineExpose({ refresh: load })
</script>

<template>
  <div class="dept-tree" v-loading="loading">
    <div class="tree-head">
      <span class="tree-title">部门</span>
      <button class="tree-reset" type="button" @click="selectAll">全部</button>
    </div>
    <el-input v-model="filterText" placeholder="筛选部门" clearable size="small" class="tree-filter" />
    <el-tree
      ref="treeRef"
      :data="nodes"
      node-key="id"
      :props="{ label: 'label', children: 'children' }"
      :filter-node-method="(value: string, data: DeptItem) => !value || data.name.includes(value)"
      highlight-current
      :current-node-key="modelValue ?? undefined"
      :expand-on-click-node="false"
      default-expand-all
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
.tree-reset {
  border: none;
  background: transparent;
  color: var(--tw-accent, #c8422e);
  font-size: 12px;
  cursor: pointer;
  padding: 2px 6px;
}
.tree-filter { margin-bottom: 8px; }
:deep(.el-tree) { flex: 1; overflow: auto; background: transparent; }
:deep(.el-tree-node__content) { height: 30px; font-size: 12px; }
</style>
