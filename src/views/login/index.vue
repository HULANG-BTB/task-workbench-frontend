<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import type { TenantOption } from '@/types/user'
import { Lock, User } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'
import { authApi } from '@/api/auth'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const username = ref('')
const password = ref('')
const tenantCode = ref('')
const loading = ref(false)

const tenantDialog = ref(false)
const tenantOptions = ref<TenantOption[]>([])
const selectedTenant = ref('')

async function doLogin(code?: string): Promise<void> {
  loading.value = true
  try {
    await auth.login(username.value, password.value, code)
    tenantDialog.value = false
    const redirect = route.query.redirect as string | undefined
    await router.push(redirect && redirect.startsWith('/') ? redirect : '/dashboard')
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '登录失败')
  } finally {
    loading.value = false
  }
}

async function submit(): Promise<void> {
  if (!username.value || !password.value) {
    ElMessage.warning('请输入账号和密码')
    return
  }
  if (tenantCode.value) {
    await doLogin(tenantCode.value)
    return
  }
  // 租户编码留空：先探测该账号可登录的租户
  loading.value = true
  try {
    const options = await authApi.tenantOptions(username.value, password.value)
    if (options.length === 0) {
      ElMessage.warning('该账号没有可登录的租户')
    } else if (options.length === 1) {
      await doLogin(options[0].tenant_code)
    } else {
      tenantOptions.value = options
      selectedTenant.value = options[0].tenant_code
      tenantDialog.value = true
    }
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '登录失败')
  } finally {
    loading.value = false
  }
}

function fillDemo(kind: 'platform' | 'admin' | 'member'): void {
  if (kind === 'platform') {
    username.value = 'platform_admin'
    password.value = 'Admin@123'
    tenantCode.value = 'platform'
  } else if (kind === 'admin') {
    username.value = 'admin'
    password.value = 'Admin@123'
    tenantCode.value = 'demo'
  } else {
    username.value = 'member01'
    password.value = 'Member@123'
    tenantCode.value = 'demo'
  }
}
</script>

<template>
  <div class="login-page">
    <section class="brand-pane">
      <div class="brand-head">
        <span class="brand-mark mono">TW</span>
        <span class="brand-name">任务工作台</span>
      </div>
      <div class="brand-body">
        <p class="eyebrow mono">MULTI-TENANT WORKSPACE / v1.0</p>
        <h1>把账号、权限与租户隔离<br />收敛到一套可复用的基础框架</h1>
        <p class="subtitle">角色 + 数据范围双维权限 · 租户行级隔离 · OAuth 2.0 会话</p>
        <ul class="feature-list">
          <li><span class="idx mono">01</span><span>租户隔离 — 所有业务数据强制绑定 tenant_id</span></li>
          <li><span class="idx mono">02</span><span>分权看板 — 本人 / 团队 / 部门 / 租户四级视角</span></li>
          <li><span class="idx mono">03</span><span>审计留痕 — 关键操作全量记录，越权访问零容忍</span></li>
        </ul>
      </div>
      <div class="brand-foot mono">SYSTEM FRAMEWORK · READY</div>
    </section>

    <section class="form-pane">
      <div class="form-card">
        <h2 class="form-title">登录</h2>
        <p class="form-desc">使用租户内账号进入工作台</p>

        <el-form label-position="top" @submit.prevent="submit">
          <el-form-item label="租户编码">
            <el-input
              v-model="tenantCode"
              placeholder="选填；留空自动列出可登录租户"
              size="large"
              autocomplete="organization"
            />
          </el-form-item>
          <el-form-item label="登录账号">
            <el-input
              v-model="username"
              placeholder="请输入账号"
              size="large"
              :prefix-icon="User"
              autocomplete="username"
            />
          </el-form-item>
          <el-form-item label="密码">
            <el-input
              v-model="password"
              type="password"
              placeholder="请输入密码"
              size="large"
              show-password
              :prefix-icon="Lock"
              autocomplete="current-password"
              @keyup.enter="submit"
            />
          </el-form-item>
          <el-button
            type="primary"
            size="large"
            class="submit-btn"
            :loading="loading"
            @click="submit"
          >
            进入工作台
          </el-button>
        </el-form>

        <div class="demo-block">
          <div class="demo-title mono">DEMO ACCOUNTS / 点击填充</div>
          <div class="demo-row">
            <button type="button" @click="fillDemo('platform')">平台管理员</button>
            <button type="button" @click="fillDemo('admin')">租户管理员</button>
            <button type="button" @click="fillDemo('member')">普通成员</button>
          </div>
        </div>

        <p class="oauth-note">
          登录遵循 OAuth 2.0（密码模式），令牌 30 分钟过期并支持刷新与吊销。
        </p>
      </div>
    </section>

    <el-dialog v-model="tenantDialog" title="选择登录租户" width="420px" align-center>
      <p class="tenant-hint">该账号同时属于多个租户，请选择本次登录的租户。</p>
      <el-radio-group v-model="selectedTenant" class="tenant-list">
        <el-radio v-for="item in tenantOptions" :key="item.tenant_id" :value="item.tenant_code">
          {{ item.tenant_name }}（{{ item.tenant_code }}）
        </el-radio>
      </el-radio-group>
      <template #footer>
        <el-button @click="tenantDialog = false">取消</el-button>
        <el-button type="primary" :loading="loading" @click="doLogin(selectedTenant)">进入工作台</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.login-page { display: flex; min-height: 100%; background: #fff; }
.brand-pane {
  width: 52%;
  background: #1e2a3a;
  color: #e8edf3;
  padding: 38px 52px;
  display: flex;
  flex-direction: column;
  position: relative;
}
.brand-head { display: flex; align-items: center; gap: 12px; }
.brand-mark {
  width: 32px; height: 32px; display: grid; place-items: center;
  background: #c8422e; color: #fff; font-size: 12px; font-weight: 700;
}
.brand-name { font-size: 16px; font-weight: 600; letter-spacing: 0.06em; }
.brand-body { margin: auto 0; max-width: 560px; }
.eyebrow { color: #7f93a9; font-size: 11px; letter-spacing: 0.14em; }
.brand-body h1 { font-size: 36px; line-height: 1.35; font-weight: 600; margin: 18px 0 12px; letter-spacing: -0.02em; }
.subtitle { color: #9aabbb; font-size: 14px; margin: 0 0 40px; }
.feature-list { list-style: none; padding: 0; margin: 0; }
.feature-list li {
  display: flex; gap: 16px; align-items: baseline;
  padding: 13px 0; border-top: 1px solid rgba(255, 255, 255, 0.1);
  color: #c9d4df; font-size: 13px;
}
.feature-list .idx { color: #c8422e; font-size: 11px; }
.brand-foot { color: #63748a; font-size: 10px; letter-spacing: 0.08em; }
.form-pane { flex: 1; display: grid; place-items: center; padding: 40px; }
.form-card { width: 100%; max-width: 380px; }
.form-title { font-size: 26px; margin: 0; font-weight: 650; }
.form-desc { color: var(--tw-ink-soft); font-size: 13px; margin: 8px 0 30px; }
.submit-btn { width: 100%; margin-top: 4px; }
.demo-block { margin-top: 28px; border-top: 1px solid var(--tw-line); padding-top: 18px; }
.demo-title { color: var(--tw-ink-soft); font-size: 10px; letter-spacing: 0.08em; }
.demo-row { display: flex; gap: 8px; margin-top: 10px; }
.demo-row button {
  flex: 1; padding: 8px 4px; font-size: 12px; cursor: pointer;
  background: #f3f6f9; border: 1px solid var(--tw-line); color: var(--tw-ink);
}
.demo-row button:hover { border-color: var(--tw-accent); color: var(--tw-accent); }
.tenant-hint { font-size: 13px; color: var(--tw-ink-soft); margin: 0 0 16px; }
.tenant-list { display: flex; flex-direction: column; gap: 12px; }
.oauth-note { font-size: 11px; color: #8a97a6; line-height: 1.6; margin-top: 20px; }
@media (max-width: 900px) { .brand-pane { display: none; } }
</style>
