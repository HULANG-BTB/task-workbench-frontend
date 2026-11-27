<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()
</script>

<template>
  <div class="forbidden">
    <div class="code mono">403</div>
    <h1>无权限访问</h1>
    <p>当前角色未被授权该菜单或操作，服务端已拒绝请求。</p>
    <el-button type="primary" @click="router.push('/dashboard')">返回工作台</el-button>
  </div>
</template>

<style scoped>
.forbidden { min-height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.code { font-size: 72px; font-weight: 600; color: var(--tw-signal); line-height: 1; }
h1 { font-size: 20px; margin: 18px 0 8px; }
p { color: var(--tw-ink-soft); font-size: 13px; margin: 0 0 24px; }
</style>
