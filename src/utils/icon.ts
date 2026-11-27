import * as ElementPlusIcons from '@element-plus/icons-vue'
import type { Component } from 'vue'

/**
 * 后端菜单表里 icon 存的是 Element Plus 图标名（如 Setting / Tickets）。
 * 这里做全量映射，后端配置任意图标名都能直接生效。
 */
const iconMap = ElementPlusIcons as unknown as Record<string, Component>

export function resolveMenuIcon(name?: string | null): Component | null {
  if (!name) return null
  return iconMap[name] ?? iconMap.Menu ?? null
}
