<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useSlots } from 'vue'

withDefaults(defineProps<{
  /** 左侧树栏宽度，仅在提供 tree 插槽时生效 */
  asideWidth?: string
  /** 是否为主区域保留内边距 */
  padded?: boolean
}>(), {
  asideWidth: '220px',
  padded: true,
})

const slots = useSlots()
const rootRef = ref<HTMLElement | null>(null)
const tableWrapRef = ref<HTMLElement | null>(null)
const tableHeight = ref(0)

let observer: ResizeObserver | null = null

/** 测量表格容器可用高度，供表格设为固定高度并内部滚动 */
function measure(): void {
  const el = tableWrapRef.value
  if (!el) return
  tableHeight.value = Math.floor(el.clientHeight)
}

onMounted(() => {
  observer = new ResizeObserver(() => measure())
  if (rootRef.value) observer.observe(rootRef.value)
  measure()
})

onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
})

defineExpose({ measure })
</script>

<template>
  <section ref="rootRef" class="tree-table-layout">
    <aside v-if="slots.tree" class="layout-aside" :style="{ width: asideWidth }">
      <slot name="tree" />
    </aside>

    <div class="layout-main" :class="{ 'no-padding': !padded }">
      <div v-if="slots.search || slots.toolbar" class="layout-toolbar">
        <div v-if="slots.search" class="toolbar-row">
          <slot name="search" />
        </div>
        <div v-if="slots.toolbar" class="toolbar-row">
          <slot name="toolbar" />
        </div>
      </div>

      <div ref="tableWrapRef" class="layout-table-wrap">
        <slot name="table" :height="tableHeight" />
      </div>

      <div v-if="slots.footer" class="layout-footer">
        <slot name="footer" />
      </div>
    </div>
  </section>
</template>

<style scoped>
.tree-table-layout {
  display: flex;
  flex: 1;
  min-width: 0;
  min-height: 0;
  width: 100%;
  height: 100%;
  background: #fff;
  border: 1px solid var(--tw-line);
  border-radius: 6px;
  overflow: hidden;
}

.layout-aside {
  flex-shrink: 0;
  min-height: 0;
  display: flex;
  padding: 16px;
  overflow: hidden;
  border-right: 1px solid var(--tw-line);
}

/* 左侧栏内的树组件由本容器统一提供内边距与分隔线 */
.layout-aside > :deep(.dept-tree) {
  padding: 0;
  border-right: none;
}

.layout-main {
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 16px;
  overflow: hidden;
}

.layout-main.no-padding {
  padding: 0;
}

.layout-toolbar {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 14px;
}

.layout-table-wrap {
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.layout-footer {
  flex-shrink: 0;
}
</style>
