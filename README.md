# 任务工作台 · 前端

Vue 3 + TypeScript + Vite + Pinia + Vue Router + Element Plus。

可作为多租户后台管理系统的前端基础模板：登录、权限路由、菜单驱动导航、表格页布局组件都已就绪，新增业务模块只需按约定加页面。

## 快速开始

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # tsc 检查 + 生产构建
```

开发态通过 Vite 代理将 `/api` 转发到 `http://localhost:8000`，需先启动后端。

## 已实现

- OAuth 2.0 登录（密码模式）、access token 自动刷新、登出吊销；租户编码留空时自动列出该账号可登录的租户并弹窗选择
- 路由守卫：未登录跳登录页、无权限跳 403；首屏先加载 userinfo 再注册动态路由，避免权限闪烁
- 侧边导航完全由后端菜单配置驱动，递归渲染，支持二级及以下任意层级（后端上限 5 级）
- 权限控制：菜单按权限过滤、路由按 `meta.permission` 拦截、按钮按权限点 `v-if` 隐藏（不使用禁用态）
- 页面：工作台、租户管理、角色管理（菜单授权）、菜单管理、部门管理（树形表格）、用户管理（租户成员：邀请已有账号 / 移除成员）/ 岗位管理（左树右表）、操作日志 / 访问日志（筛选 + 详情抽屉）
- 用户与租户多对多：一个账号可登录多个租户，角色与数据范围按「当前会话租户」计算
- 登录后切换租户：点击顶栏租户标签切换，后端重新签发令牌并吊销旧会话，用户信息、菜单与动态路由按目标租户重建
- 租户套餐：平台侧「套餐管理」配置功能与配额、「功能管理」手动发布功能；租户侧「我的套餐」查看用量/有效期/功能清单；租户管理页支持变更套餐与查看订阅记录。顶栏展示当前套餐，到期时显示宽限期/已到期提示
- 功能管理可视化配置：权限点改成多选下拉（代码扫描清单，支持新建与历史值兜底），默认菜单模板改成树形编辑器（`src/components/FeatureMenuEditor.vue`）——增删节点、拖拽排序按钮、组件从登记项选、权限点从下拉选、外链填 URL；保存前校验 key 唯一/名称/组件/路径，不再手填 JSON
- 菜单按套餐对账：套餐功能增减后租户菜单自动挂起/恢复，租户可「从功能添加」「恢复已删除」，自定义导航支持外链但不可修改组件与权限点
- 时间统一由 `src/utils/format.ts` 处理：后端返回带时区标记的 UTC 时间，前端按本地时区展示，避免差 8 小时

## 新增页面（后端三步走的第 3 步）

前提：后端已完成菜单种子与数据迁移（见后端 README 的「新增业务模块」）。在「菜单管理」新增或编辑菜单时，**前端组件**和**权限点**都从下拉框选择，不用手填：组件选项来自 `src/views/entry.ts`，权限点选项来自后端对所有接口的自动扫描。选中组件后会自动带出路由路径，可再改。

动态路由只从 `entry.ts` 解析组件，**不需要改 `router/`**：页面没登记 → 菜单打开是占位页；菜单没配 → 访问不到（走 404）。

### 1. 建页面文件并登记到 `entry.ts`

菜单的 `component` 字段取值 = `src/views/entry.ts` 里登记的 `key`：

```ts
// src/views/entry.ts
{
  key: 'contract/list',           // 菜单 component 字段存这个值
  label: '合同列表',               // 菜单管理页下拉框与列表里显示的名称
  group: '合同管理',               // 下拉框分组名
  loader: () => import('./contract/list.vue'),
}
```

`key` 与文件路径解耦（如 `system/user` 对应 `views/user/index.vue`），`label` / `group` 只用于展示。`entry.ts` 同时提供 `resolveView`（路由用）、`viewGroups`（下拉框用）、`isRegisteredView` / `viewLabel`（菜单列表用）。

> 动态路由只从 `entry.ts` 取组件：页面文件建好但没登记 → 菜单打开是占位页；菜单没配 → 访问不到（走兜底重定向）。调试期可先在「菜单管理」加一条临时菜单。

### 2. 补接口封装与类型

```ts
// src/types/contract.ts
import type { PageQuery } from './common'

export interface ContractItem {
  id: string
  name: string
  status: string
}

export type ContractQuery = PageQuery
```

```ts
// src/api/contract.ts
import { api } from './request'
import type { PageData } from '@/types/common'
import type { ContractItem, ContractQuery } from '@/types/contract'

export const contractApi = {
  list: (params: ContractQuery): Promise<PageData<ContractItem>> =>
    api.get<PageData<ContractItem>>('/contracts', params),
}
```

`api` 已统一解包后端 `{code, message, data}` 信封并处理 401 自动刷新，业务代码直接拿 `data`。

### 3. 选布局组件

| 场景 | 组件 | 说明 |
|---|---|---|
| 带表格/列表的页面 | `TreeTableLayout` | 自动测量可用高度，表格内部滚动，页面不用算高度 |
| 工作台等非表格页面 | `PagePanel` | 提供 `#toolbar` / `#aside` / 默认 / `#footer` 插槽 |

`TreeTableLayout` 插槽：

- `#search`：toolbar 第一行，搜索框、筛选、查询按钮、`TOTAL` 统计
- `#toolbar`：toolbar 第二行，新增/批量删除/导出等操作按钮
- `#tree`：可选，左侧树（宽度 `aside-width`，默认 220px）
- `#table="{ height }"`：表格，`:height="height"` 绑定组件算出的高度
- `#footer`：分页

### 4. 接权限

页面里的权限点必须与后端 `require_permissions(...)` 的字符串**逐字一致**。配菜单时不用手打：菜单管理页的「权限点」下拉来自 `GET /api/v1/menus/permissions`——后端遍历所有接口的权限依赖自动收集，不查数据库，所以下拉里每一项都能对应到真实接口。按权限点、接口说明或模块名都能搜；纯前端控制、没有对应接口的权限点，直接在下拉里输入新值回车创建。编辑历史菜单时，若当前值不在接口清单里（如页面级 `dashboard:view`），下拉会补一条「当前值（接口未声明）」，不会丢值。

```ts
const auth = useAuthStore()
const canCreate = computed(() => auth.hasPermission('contract:create'))
const canUpdate = computed(() => auth.hasPermission('contract:update'))
const canDelete = computed(() => auth.hasPermission('contract:delete'))
const canRowAction = computed(() => auth.hasAnyPermission('contract:update', 'contract:delete'))
```

### 最小示例（表格页 + 分页）

```vue
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import TreeTableLayout from '@/components/TreeTableLayout.vue'
import { contractApi } from '@/api/contract'
import { useAuthStore } from '@/stores/auth'
import type { ContractItem } from '@/types/contract'

const auth = useAuthStore()
const canCreate = computed(() => auth.hasPermission('contract:create'))
const canUpdate = computed(() => auth.hasPermission('contract:update'))
const canDelete = computed(() => auth.hasPermission('contract:delete'))
const canRowAction = computed(() => auth.hasAnyPermission('contract:update', 'contract:delete'))

const loading = ref(false)
const rows = ref<ContractItem[]>([])
const total = ref(0)
const query = reactive({ page: 1, size: 20, keyword: '' })

async function load(): Promise<void> {
  loading.value = true
  try {
    const data = await contractApi.list({
      page: query.page,
      size: query.size,
      keyword: query.keyword.trim() || undefined,
    })
    rows.value = data.items
    total.value = data.total
  } finally {
    loading.value = false
  }
}

function search(): void {
  query.page = 1
  void load()
}

onMounted(() => { void load() })
</script>

<template>
  <div class="page">
    <TreeTableLayout>
      <template #search>
        <el-input
          v-model="query.keyword"
          placeholder="搜索合同名称"
          clearable
          style="width: 240px"
          @keyup.enter="search"
        />
        <el-button @click="search">查询</el-button>
        <div class="toolbar-spacer" />
        <span class="mono total-hint">TOTAL {{ total }}</span>
      </template>

      <template v-if="canCreate" #toolbar>
        <el-button type="primary">新增合同</el-button>
      </template>

      <template #table="{ height }">
        <el-table v-loading="loading" :data="rows" border stripe :height="height">
          <el-table-column prop="name" label="合同名称" min-width="200" />
          <el-table-column prop="status" label="状态" width="100" />
          <el-table-column v-if="canRowAction" label="操作" width="140" fixed="right">
            <template #default="{ row }">
              <el-button v-if="canUpdate" link type="primary">编辑</el-button>
              <el-button v-if="canDelete" link type="danger">删除</el-button>
            </template>
          </el-table-column>
          <template #empty>
            <el-empty description="暂无数据" />
          </template>
        </el-table>
      </template>

      <template #footer>
        <div class="pagination">
          <el-pagination
            v-model:current-page="query.page"
            v-model:page-size="query.size"
            :total="total"
            layout="prev, pager, next, sizes"
            :page-sizes="[10, 20, 50]"
            @current-change="load"
            @size-change="query.page = 1; load()"
          />
        </div>
      </template>
    </TreeTableLayout>
  </div>
</template>
```

## 页面约定（新增模块必须遵守）

- **新增页面必须在 `src/views/entry.ts` 注册**（key + label + group），否则菜单关联不到组件，页面会落到占位页；菜单管理页组件下拉框也只列出已登记的页面。
- **权限点字符串与后端接口逐字对齐**：`hasPermission('system:user:resetPwd')` 必须和 `require_permissions("system:user:resetPwd")` 一致（大小写敏感）。配菜单时用下拉选，不要手打。
- **不要写 `page-head` / `page-header` 页头**（标题 + 说明 + 右上角按钮）。标题已在面包屑/菜单里，全局样式也没有这类 class。
- **toolbar 固定两行**：第一行搜索/筛选/查询/`TOTAL`，第二行操作按钮。新增按钮放第二行，不得放页头。
- **页面根节点统一 `<div class="page">`**，不要自己写 `overflow: auto` 或固定高度——高度链路是 `html/body/#app → .layout → .main → .main-inner → .page → 布局组件`，打断后会失去撑满效果。
- **所有表格页基于 `TreeTableLayout`**，不要手写 toolbar 和表格高度；非表格页用 `PagePanel`。
- **按钮权限一律用 `v-if` 隐藏**，不要用 `:disabled` 置灰；「操作」列用 `canRowAction` 控制整列显隐，避免出现空列。只有表单字段的编辑态只读（如编码不可改）才允许 `:disabled`。
- **树组件 label 直接用数据自身的 `name`**（`treeProps = { label: 'name', children: 'children' }`），不要额外拼计数；异步树要显式维护展开键。
- 页面归属：部门管理保持**单面板 + 树形表格**；左树右表只用于用户管理、岗位管理。
- 工作台等入口卡片的跳转用 `router.push('/system/user')` 这类完整路径，与菜单 `path` 保持一致，保证侧边栏高亮正确。

## 演示账号

| 账号 | 密码 | 租户编码 | 角色 |
|---|---|---|---|
| platform_admin | Admin@123 | platform | 平台管理员 |
| admin | Admin@123 | demo | 租户管理员 |
| member01 | Member@123 | demo | 普通成员 |
| cross_tenant_user | Cross@123 | demo / platform | 跨租户用户（用于演示登录后切换租户，由后端冒烟测试创建） |

## 目录结构

```
src/
├── api/       请求封装（统一信封解包 + 401 自动刷新）与各模块接口
├── types/     与后端 OpenAPI 对应的 TypeScript 契约
├── stores/    Pinia 状态（认证上下文、权限判定）
├── router/    静态路由、守卫、按菜单动态注册路由
├── layouts/   主布局（侧边菜单 + 顶栏 + 内容区）
├── components/ TreeTableLayout / PagePanel / DeptTree / SideMenuItem
├── utils/     菜单路径解析、图标映射、令牌存取
└── views/     页面；entry.ts 是页面组件登记表（菜单 component 的取值来源）
```
