<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const title = computed(() => (route.meta.title as string | undefined) ?? '该页面')
</script>

<template>
  <div class="placeholder">
    <div class="label mono">PAGE PENDING</div>
    <h1>{{ title }}</h1>
    <p>该菜单已在系统菜单中配置，对应页面尚未开发。</p>
  </div>
</template>

<style scoped>
.placeholder {
  min-height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: #fff;
  border: 1px solid var(--tw-line);
  border-radius: 6px;
}
.label { font-size: 10px; letter-spacing: 0.12em; color: var(--tw-ink-soft); }
h1 { font-size: 20px; margin: 14px 0 8px; }
p { color: var(--tw-ink-soft); font-size: 13px; margin: 0; }
</style>
