<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import TreeTableLayout from '@/components/TreeTableLayout.vue'
import { logApi } from '@/api/log'
import { formatDateTime, formatDuration } from '@/utils/format'
import type { OperationLogItem } from '@/types/log'

const loading = ref(false)
const rows = ref<OperationLogItem[]>([])
const total = ref(0)
const modules = ref<string[]>([])
const query = reactive({ page: 1, size: 20, keyword: '', module: '', status: '' })
const timeRange = ref<[string, string] | null>(null)
const detailVisible = ref(false)
const detail = ref<OperationLogItem | null>(null)

async function load(): Promise<void> {
  loading.value = true
  try {
    const data = await logApi.operations({
      page: query.page,
      size: query.size,
      keyword: query.keyword || undefined,
      module: query.module || undefined,
      status: query.status || undefined,
      start_time: timeRange.value?.[0],
      end_time: timeRange.value?.[1],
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

function reset(): void {
  query.keyword = ''
  query.module = ''
  query.status = ''
  timeRange.value = null
  search()
}

function openDetail(row: OperationLogItem): void {
  detail.value = row
  detailVisible.value = true
}

/** 变更快照是 JSON 字符串，格式化后展示；解析失败就原样输出 */
function pretty(value: string | null): string {
  if (!value) return '—'
  try {
    return JSON.stringify(JSON.parse(value), null, 2)
  } catch {
    return value
  }
}

onMounted(async () => {
  modules.value = await logApi.operationModules().catch(() => [])
  await load()
})
</script>

<template>
  <div class="page">
    <TreeTableLayout>
      <template #search>
        <el-input
          v-model="query.keyword"
          placeholder="搜索操作人 / 操作 / 路径"
          clearable
          style="width: 200px"
          @keyup.enter="search"
        />
        <el-select v-model="query.module" placeholder="模块" clearable style="width: 120px">
          <el-option v-for="item in modules" :key="item" :label="item" :value="item" />
        </el-select>
        <el-select v-model="query.status" placeholder="结果" clearable style="width: 100px">
          <el-option label="成功" value="success" />
          <el-option label="失败" value="failed" />
        </el-select>
        <el-date-picker
          v-model="timeRange"
          type="datetimerange"
          value-format="YYYY-MM-DDTHH:mm:ss"
          start-placeholder="开始时间"
          end-placeholder="结束时间"
          style="width: 330px"
        />
        <el-button type="primary" @click="search">查询</el-button>
        <el-button @click="reset">重置</el-button>
        <div class="toolbar-spacer" />
        <span class="mono total-hint">TOTAL {{ total }}</span>
      </template>
      <template #toolbar>
        <el-button :loading="loading" @click="load">刷新</el-button>
      </template>

      <template #table="{ height }">
        <el-table :data="rows" v-loading="loading" border stripe :height="height">
          <el-table-column label="时间" width="160">
            <template #default="{ row }">
              <span class="mono">{{ formatDateTime(row.created_at) }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="actor_name" label="操作人" width="100" />
          <el-table-column prop="module" label="模块" width="110" />
          <el-table-column prop="action" label="操作" min-width="160" show-overflow-tooltip />
          <el-table-column label="请求" min-width="220" show-overflow-tooltip>
            <template #default="{ row }">
              <el-tag size="small" type="info" class="method-tag">{{ row.method }}</el-tag>
              <span class="mono path-text">{{ row.path }}</span>
            </template>
          </el-table-column>
          <el-table-column label="结果" width="86">
            <template #default="{ row }">
              <el-tag size="small" :type="row.status === 'success' ? 'success' : 'danger'">
                {{ row.status === 'success' ? '成功' : '失败' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="耗时" width="90">
            <template #default="{ row }">
              <span class="mono">{{ formatDuration(row.duration_ms) }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="ip" label="IP" width="130" />
          <el-table-column label="操作" width="76" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="openDetail(row)">详情</el-button>
            </template>
          </el-table-column>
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

    <el-drawer v-model="detailVisible" title="操作详情" size="540px">
      <template v-if="detail">
        <el-descriptions :column="1" border size="small">
          <el-descriptions-item label="时间">{{ formatDateTime(detail.created_at) }}</el-descriptions-item>
          <el-descriptions-item label="操作人">{{ detail.actor_name || '—' }}</el-descriptions-item>
          <el-descriptions-item label="模块">{{ detail.module || '—' }}</el-descriptions-item>
          <el-descriptions-item label="操作">{{ detail.action || '—' }}</el-descriptions-item>
          <el-descriptions-item label="请求">
            <span class="mono">{{ detail.method }} {{ detail.path }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="结果">
            <el-tag size="small" :type="detail.status === 'success' ? 'success' : 'danger'">
              {{ detail.status === 'success' ? '成功' : '失败' }}
            </el-tag>
            <span class="mono status-code">{{ detail.status_code ?? '—' }}</span>
          </el-descriptions-item>
          <el-descriptions-item v-if="detail.error_message" label="错误">
            {{ detail.error_message }}
          </el-descriptions-item>
          <el-descriptions-item label="耗时">{{ formatDuration(detail.duration_ms) }}</el-descriptions-item>
          <el-descriptions-item label="IP">{{ detail.ip || '—' }}</el-descriptions-item>
          <el-descriptions-item label="UA">{{ detail.user_agent || '—' }}</el-descriptions-item>
          <el-descriptions-item v-if="detail.target_id" label="对象">
            <span class="mono">{{ detail.target_type || '—' }} / {{ detail.target_id }}</span>
          </el-descriptions-item>
        </el-descriptions>

        <div class="diff-title">变更前</div>
        <pre class="diff-box">{{ pretty(detail.before_state) }}</pre>
        <div class="diff-title">变更后</div>
        <pre class="diff-box">{{ pretty(detail.after_state) }}</pre>
      </template>
    </el-drawer>
  </div>
</template>

<style scoped>
.total-hint { color: var(--tw-ink-soft); font-size: 11px; }
.method-tag { margin-right: 6px; }
.path-text { font-size: 11px; }
.status-code { margin-left: 8px; color: var(--tw-ink-soft); font-size: 11px; }
.diff-title { margin: 16px 0 6px; color: var(--tw-ink-soft); font-size: 12px; }
.diff-box {
  margin: 0;
  padding: 10px;
  max-height: 220px;
  overflow: auto;
  border: 1px solid var(--tw-line);
  border-radius: 4px;
  background: var(--el-fill-color-lighter);
  font-size: 11px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-all;
}
</style>
