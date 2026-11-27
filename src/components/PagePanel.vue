<script setup lang="ts">
withDefaults(defineProps<{
  /** 左侧栏宽度，仅在提供 aside 插槽时生效 */
  asideWidth?: string
  /** 是否为主区域保留内边距 */
  padded?: boolean
}>(), {
  asideWidth: '220px',
  padded: true,
})
</script>

<template>
  <section class="page-panel">
    <aside v-if="$slots.aside" class="panel-aside" :style="{ width: asideWidth }">
      <slot name="aside" />
    </aside>
    <div class="panel-main" :class="{ 'no-padding': !padded }">
      <div v-if="$slots.toolbar" class="panel-toolbar">
        <slot name="toolbar" />
      </div>
      <div class="panel-body">
        <slot />
      </div>
      <div v-if="$slots.footer" class="panel-footer">
        <slot name="footer" />
      </div>
    </div>
  </section>
</template>

<style scoped>
.page-panel {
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

.panel-aside {
  flex-shrink: 0;
  min-height: 0;
  display: flex;
  padding: 16px;
  overflow: hidden;
  border-right: 1px solid var(--tw-line);
}

/* 左侧栏内的树组件由本容器统一提供内边距与分隔线 */
.panel-aside > :deep(.dept-tree) {
  padding: 0;
  border-right: none;
}

.panel-main {
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 16px;
  overflow: hidden;
}

.panel-main.no-padding {
  padding: 0;
}

.panel-toolbar {
  flex-shrink: 0;
}

.panel-body {
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* 表格作为主体时撑满剩余高度，由 el-table 内部滚动 */
.panel-body > :deep(.el-table) {
  flex: 1;
  min-height: 0;
}

.panel-footer {
  flex-shrink: 0;
}
</style>
