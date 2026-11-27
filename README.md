# 任务工作台 · 前端

Vue 3 + TypeScript + Vite + Pinia + Vue Router + Element Plus。

## 快速开始

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # tsc 检查 + 生产构建
```

开发态通过 Vite 代理将 `/api` 转发到 `http://localhost:8000`，需先启动后端。

## 已实现

- OAuth 2.0 登录（密码模式）、令牌自动刷新、登出吊销
- 路由守卫：未登录跳登录页、无权限跳 403
- 租户管理、角色管理（菜单授权）、菜单管理、部门管理（树形）
- 用户管理与岗位管理：左侧部门树 + 右侧业务列表，点击部门过滤（含下级）；新增用户默认归属选中部门、岗位按部门联动；新增岗位归属选中部门
- 侧边栏按权限过滤；工作台展示身份与数据范围上下文

## 演示账号

| 账号 | 密码 | 租户编码 | 角色 |
|---|---|---|---|
| platform_admin | Admin@123 | platform | 平台管理员 |
| admin | Admin@123 | demo | 租户管理员 |
| member01 | Member@123 | demo | 普通成员 |

## 目录结构

```
src/
├── api/       请求封装（统一信封解包 + 401 自动刷新）
├── types/     与后端 OpenAPI 对应的 TypeScript 契约
├── stores/    Pinia 状态（认证上下文）
├── router/    路由与权限守卫
├── layouts/   主布局
└── views/     页面
```
