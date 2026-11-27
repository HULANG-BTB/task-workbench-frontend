import type { MenuNode } from '@/types/auth'

/** 按钮、隐藏、停用的节点不进入侧边导航。 */
export function isNavHidden(node: MenuNode): boolean {
  return node.type === 'button' || node.visible === false || node.status !== 'active'
}

/** 侧边栏可渲染的子节点。 */
export function navChildren(node: MenuNode): MenuNode[] {
  return (node.children ?? []).filter((child) => !isNavHidden(child))
}

/** 支持绝对路径与相对路径（相对路径按父级拼接）。 */
export function resolveMenuPath(node: MenuNode, parentPath = ''): string {
  const raw = (node.path ?? '').trim()
  if (!raw) return ''
  if (raw.startsWith('/')) return raw
  const base = parentPath.replace(/\/+$/, '')
  return base ? `${base}/${raw}` : `/${raw}`
}

/** el-menu 的 index：有路径用路径，无路径用节点 id 保证唯一。 */
export function menuIndex(node: MenuNode, parentPath = ''): string {
  return resolveMenuPath(node, parentPath) || `menu-${node.id}`
}

interface LocatedMenu {
  activeIndex: string
  openKeys: string[]
}

interface Candidate extends LocatedMenu {
  matchedLength: number
}

function collect(
  nodes: MenuNode[],
  targetPath: string,
  parentPath: string,
  ancestors: string[],
  out: Candidate[],
): void {
  for (const node of nodes) {
    if (isNavHidden(node)) continue
    const fullPath = resolveMenuPath(node, parentPath)
    const index = fullPath || `menu-${node.id}`
    const children = navChildren(node)

    // 取最长前缀匹配，兼容详情页等子路径（/system/user/123 命中 /system/user）
    if (fullPath && (targetPath === fullPath || targetPath.startsWith(`${fullPath}/`))) {
      out.push({ activeIndex: index, openKeys: [...ancestors], matchedLength: fullPath.length })
    }

    if (children.length) {
      collect(children, targetPath, fullPath, [...ancestors, index], out)
    }
  }
}

/**
 * 根据当前路由定位需要高亮的菜单项，以及需要展开的祖先目录。
 * 递归遍历，因此二级、三级、四级菜单都能正确定位。
 */
export function locateMenu(nodes: MenuNode[], targetPath: string): LocatedMenu | null {
  const candidates: Candidate[] = []
  collect(nodes, targetPath, '', [], candidates)
  if (!candidates.length) return null
  candidates.sort((a, b) => b.matchedLength - a.matchedLength)
  const { activeIndex, openKeys } = candidates[0]
  return { activeIndex, openKeys }
}
