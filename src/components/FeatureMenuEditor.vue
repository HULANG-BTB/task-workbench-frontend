<script setup lang="ts">
/**
 * 功能默认菜单模板的可视化编辑器。
 *
 * 模板节点 key 是对账稳定标识（feature_node），必须唯一且不易变；
 * component 只能从 entry.ts 登记项里选，permission 从代码扫描的权限点清单里选，
 * 避免平台管理员手填拼错。支持跨功能挂载的 parent_key 与外链 url。
 */
import { computed } from 'vue'
import { ElMessage } from 'element-plus'
import { viewGroups } from '@/views/entry'
import type { MenuTemplateNode, PermissionOption } from '@/types/plan'

const props = withDefaults(defineProps<{
  nodes: MenuTemplateNode[]
  permissions: PermissionOption[]
  depth?: number
  maxDepth?: number
}>(), { depth: 0, maxDepth: 5 })

const emit = defineEmits<{ change: [] }>()

const baseDepth = computed(() => props.depth)
const canAddChild = computed(() => props.depth < props.maxDepth)

const groupedPermissions = computed(() => {
  const map = new Map<string, PermissionOption[]>()
  for (const item of props.permissions) {
    const list = map.get(item.group) || []
    list.push(item)
    map.set(item.group, list)
  }
  // 模板里已填但代码清单里没有的权限点（如页面级 dashboard:view）：保留为可选项
  const known = new Set(props.permissions.map((item) => item.code))
  const used = new Map<string, PermissionOption>()
  const walk = (nodes: MenuTemplateNode[]): void => {
    for (const node of nodes) {
      if (node.permission && !known.has(node.permission) && !used.has(node.permission)) {
        used.set(node.permission, {
          code: node.permission, group: '模板已有', summary: '代码清单中未声明，建议核对', apis: [],
        })
      }
      walk(node.children || [])
    }
  }
  walk(props.nodes)
  if (used.size) map.set('模板已有', Array.from(used.values()))
  return Array.from(map, ([label, items]) => ({ label, items }))
})

function notify(): void {
  emit('change')
}

function newChild(): MenuTemplateNode {
  return { key: '', name: '', type: 'menu', sort: props.nodes.length, children: [] }
}

function addNode(): void {
  props.nodes.push(newChild())
  notify()
}

function addChild(node: MenuTemplateNode): void {
  if (!canAddChild.value) {
    ElMessage.warning(`菜单最多 ${props.maxDepth} 级`)
    return
  }
  node.children = node.children || []
  node.children.push(newChild())
  notify()
}

function removeNode(index: number): void {
  props.nodes.splice(index, 1)
  notify()
}

function move(index: number, step: number): void {
  const target = index + step
  if (target < 0 || target >= props.nodes.length) return
  const current = props.nodes[index]
  props.nodes.splice(index, 1)
  props.nodes.splice(target, 0, current)
  props.nodes.forEach((node, i) => { node.sort = i })
  notify()
}

defineExpose({
  /** 校验整棵树，返回错误文案；空数组表示通过 */
  validate(): string[] {
    const errors: string[] = []
    const keys = new Set<string>()
    const walk = (nodes: MenuTemplateNode[], level: number): void => {
      for (const node of nodes) {
        const label = node.name || node.key || '未命名节点'
        if (!node.key?.trim()) errors.push(`「${label}」缺少节点标识 key`)
        else if (keys.has(node.key)) errors.push(`节点标识「${node.key}」重复`)
        else keys.add(node.key)
        if (!node.name?.trim()) errors.push(`节点「${node.key || '?'}」缺少名称`)
        if (node.type === 'menu' && !node.component) {
          errors.push(`「${label}」类型为页面，必须选择前端组件`)
        }
        if (node.type === 'menu' && !node.path?.trim()) {
          errors.push(`「${label}」类型为页面，必须填写路径`)
        }
        if (node.type === 'link' && !node.url?.trim()) {
          errors.push(`「${label}」类型为外链，必须填写 URL`)
        }
        if (node.type === 'button' && !node.permission?.trim()) {
          errors.push(`「${label}」类型为按钮，建议绑定权限点`)
        }
        if (level >= props.maxDepth) errors.push(`「${label}」超过最大层级 ${props.maxDepth}`)
        walk(node.children || [], level + 1)
      }
    }
    walk(props.nodes, baseDepth.value + 1)
    return errors
  },
})
</script>

<template>
  <div class="feature-menu-editor">
    <div v-for="(node, index) in nodes" :key="node.key || `new-${index}`" class="menu-node">
      <div class="node-head">
        <span class="node-level mono">L{{ depth + 1 }}</span>
        <el-select v-model="node.type" size="small" style="width: 108px" @change="notify">
          <el-option label="目录" value="directory" />
          <el-option label="页面" value="menu" />
          <el-option label="按钮" value="button" />
          <el-option label="外链" value="link" />
        </el-select>
        <el-input v-model="node.name" size="small" placeholder="显示名称" style="width: 150px" @input="notify" />
        <el-input v-model="node.key" size="small" placeholder="节点标识 key" class="key-input" @input="notify" />
        <el-input-number v-model="node.sort" :min="0" size="small" controls-position="right" style="width: 92px" @change="notify" />
        <div class="node-actions">
          <el-button v-if="canAddChild && node.type !== 'button'" size="small" link type="primary" @click="addChild(node)">加子</el-button>
          <el-button size="small" link :disabled="index === 0" @click="move(index, -1)">↑</el-button>
          <el-button size="small" link :disabled="index === nodes.length - 1" @click="move(index, 1)">↓</el-button>
          <el-button size="small" link type="danger" @click="removeNode(index)">删除</el-button>
        </div>
      </div>

      <div class="node-fields">
        <template v-if="node.type === 'directory' || node.type === 'menu'">
          <label>路径</label>
          <el-input v-model="node.path" size="small" placeholder="/system/xxx" @input="notify" />
          <label>图标</label>
          <el-input v-model="node.icon" size="small" placeholder="Element Plus 图标名，如 Setting" @input="notify" />
        </template>
        <template v-if="node.type === 'menu'">
          <label>前端组件</label>
          <el-select
            v-model="node.component"
            size="small"
            filterable
            clearable
            placeholder="从登记组件中选择"
            style="width: 100%"
            @change="notify"
          >
            <el-option-group v-for="group in viewGroups" :key="group.label" :label="group.label">
              <el-option
                v-for="entry in group.entries"
                :key="entry.key"
                :label="`${entry.label}（${entry.key}）`"
                :value="entry.key"
              />
            </el-option-group>
          </el-select>
        </template>
        <template v-if="node.type === 'link'">
          <label>外链 URL</label>
          <el-input v-model="node.url" size="small" placeholder="https://example.com" @input="notify" />
        </template>
        <template v-if="node.type === 'menu' || node.type === 'button'">
          <label>权限点</label>
          <el-select
            v-model="node.permission"
            size="small"
            filterable
            clearable
            allow-create
            default-first-option
            placeholder="选择或输入权限点"
            style="width: 100%"
            @change="notify"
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
        </template>
        <label>挂载父级 key</label>
        <el-input
          v-model="node.parent_key"
          size="small"
          placeholder="选填；填其他功能的目录 key 可跨功能挂载，如 system"
          @input="notify"
        />
      </div>

      <div v-if="node.children?.length" class="node-children">
        <FeatureMenuEditor
          :nodes="node.children"
          :permissions="permissions"
          :depth="depth + 1"
          :max-depth="maxDepth"
          @change="notify"
        />
      </div>
    </div>

    <el-button size="small" dashed @click="addNode">+ 新增{{ depth ? '子' : '' }}节点</el-button>
  </div>
</template>

<style scoped>
.feature-menu-editor { display: flex; flex-direction: column; gap: 8px; }
.menu-node {
  border: 1px solid var(--tw-line);
  background: var(--tw-surface-soft, #fbfcfd);
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.node-head { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.node-level { font-size: 10px; color: var(--tw-ink-soft); min-width: 22px; }
.key-input { flex: 1; min-width: 130px; }
.node-actions { margin-left: auto; display: flex; align-items: center; gap: 2px; }
.node-fields {
  display: grid;
  grid-template-columns: 92px 1fr;
  gap: 6px 8px;
  align-items: center;
}
.node-fields label { font-size: 11px; color: var(--tw-ink-soft); text-align: right; }
.node-children { margin-left: 18px; padding-left: 10px; border-left: 2px solid var(--tw-line); }
</style>
