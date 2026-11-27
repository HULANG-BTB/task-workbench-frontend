<script setup lang="ts">
import { computed } from 'vue'
import type { Component } from 'vue'
import type { MenuNode } from '@/types/auth'
import { menuIndex, navChildren, resolveMenuPath } from '@/utils/menu'
import { resolveMenuIcon } from '@/utils/icon'

defineOptions({ name: 'SideMenuItem' })

const props = defineProps<{
  item: MenuNode
  parentPath?: string
}>()

const parentPath = computed(() => props.parentPath ?? '')
const children = computed(() => navChildren(props.item))
const fullPath = computed(() => resolveMenuPath(props.item, parentPath.value))
const index = computed(() => menuIndex(props.item, parentPath.value))
const icon = computed<Component | null>(() => resolveMenuIcon(props.item.icon))
</script>

<template>
  <!-- 有子节点 → 可展开的分组，递归渲染任意层级 -->
  <el-sub-menu v-if="children.length" :index="index">
    <template #title>
      <el-icon v-if="icon"><component :is="icon" /></el-icon>
      <span>{{ item.name }}</span>
    </template>
    <SideMenuItem
      v-for="child in children"
      :key="child.id"
      :item="child"
      :parent-path="fullPath"
    />
  </el-sub-menu>

  <!-- 叶子节点 → 可点击页面 -->
  <el-menu-item v-else :index="index">
    <el-icon v-if="icon"><component :is="icon" /></el-icon>
    <template #title>
      <span>{{ item.name }}</span>
    </template>
  </el-menu-item>
</template>
