<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()
</script>

<template>
  <div class="not-found">
    <div class="code mono">404</div>
    <h1>页面不存在</h1>
    <p>该地址没有对应页面，可能菜单已被删除或前端组件未登记。</p>
    <el-button type="primary" @click="router.push('/dashboard')">返回工作台</el-button>
  </div>
</template>

<style scoped>
.not-found { min-height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.code { font-size: 72px; font-weight: 600; color: var(--tw-ink-soft); line-height: 1; }
h1 { font-size: 20px; margin: 18px 0 8px; }
p { color: var(--tw-ink-soft); font-size: 13px; margin: 0 0 24px; }
</style>
