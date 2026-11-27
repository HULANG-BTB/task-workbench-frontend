<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import TreeTableLayout from '@/components/TreeTableLayout.vue'
import { logApi } from '@/api/log'
import { formatDateTime, formatDuration } from '@/utils/format'
import type { AccessLogItem } from '@/types/log'

const loading = ref(false)
const rows = ref<AccessLogItem[]>([])
const total = ref(0)
const query = reactive({ page: 1, size: 20, keyword: '', method: '', status: '' })
const timeRange = ref<[string, string] | null>(null)
const detailVisible = ref(false)
const detail = ref<AccessLogItem | null>(null)

async function load(): Promise<void> {
  loading.value = true
  try {
    const data = await logApi.access({
      page: query.page,
      size: query.size,
      keyword: query.keyword || undefined,
      method: query.method || undefined,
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
  query.method = ''
  query.status = ''
  timeRange.value = null
  search()
}

function statusType(code: number | null): 'success' | 'info' | 'warning' | 'danger' {
  if (code === null) return 'info'
  if (code < 300) return 'success'
  if (code < 400) return 'info'
  if (code < 500) return 'warning'
  return 'danger'
}

function methodType(method: string | null): 'success' | 'primary' | 'warning' | 'danger' | 'info' {
  switch (method) {
    case 'GET':
      return 'primary'
    case 'POST':
      return 'success'
    case 'PUT':
    case 'PATCH':
      return 'warning'
    case 'DELETE':
      return 'danger'
    default:
      return 'info'
  }
}

function openDetail(row: AccessLogItem): void {
  detail.value = row
  detailVisible.value = true
}

onMounted(load)
</script>

<template>
  <div class="page">
    <TreeTableLayout>
      <template #search>
        <el-input
          v-model="query.keyword"
          placeholder="搜索用户 / 路径 / 接口"
          clearable
          style="width: 200px"
          @keyup.enter="search"
        />
        <el-select v-model="query.method" placeholder="方法" clearable style="width: 110px">
          <el-option v-for="item in ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']" :key="item" :label="item" :value="item" />
        </el-select>
        <el-select v-model="query.status" placeholder="状态码" clearable style="width: 130px">
          <el-option label="2xx 成功" value="2xx" />
          <el-option label="4xx 客户端错误" value="4xx" />
          <el-option label="5xx 服务端错误" value="5xx" />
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
          <el-table-column label="用户" width="110">
            <template #default="{ row }">{{ row.username || '匿名' }}</template>
          </el-table-column>
          <el-table-column label="方法" width="90">
            <template #default="{ row }">
              <el-tag size="small" :type="methodType(row.method)">{{ row.method }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="路径" min-width="280" show-overflow-tooltip>
            <template #default="{ row }"><span class="mono path-text">{{ row.path }}</span></template>
          </el-table-column>
          <el-table-column prop="summary" label="接口" min-width="180" show-overflow-tooltip />
          <el-table-column label="状态码" width="94">
            <template #default="{ row }">
              <el-tag size="small" :type="statusType(row.status_code)">{{ row.status_code ?? '—' }}</el-tag>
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
            :page-sizes="[20, 50, 100]"
            @current-change="load"
            @size-change="query.page = 1; load()"
          />
        </div>
      </template>
    </TreeTableLayout>

    <el-drawer v-model="detailVisible" title="请求详情" size="520px">
      <el-descriptions v-if="detail" :column="1" border size="small">
        <el-descriptions-item label="时间">{{ formatDateTime(detail.created_at) }}</el-descriptions-item>
        <el-descriptions-item label="用户">{{ detail.username || '匿名（未登录）' }}</el-descriptions-item>
        <el-descriptions-item label="请求">
          <el-tag size="small" :type="methodType(detail.method)">{{ detail.method }}</el-tag>
          <span class="mono detail-path">{{ detail.path }}</span>
        </el-descriptions-item>
        <el-descriptions-item label="接口">{{ detail.summary || '—' }}</el-descriptions-item>
        <el-descriptions-item label="状态码">
          <el-tag size="small" :type="statusType(detail.status_code)">{{ detail.status_code ?? '—' }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="耗时">{{ formatDuration(detail.duration_ms) }}</el-descriptions-item>
        <el-descriptions-item label="IP">{{ detail.ip || '—' }}</el-descriptions-item>
        <el-descriptions-item label="UA">{{ detail.user_agent || '—' }}</el-descriptions-item>
      </el-descriptions>
    </el-drawer>
  </div>
</template>

<style scoped>
.total-hint { color: var(--tw-ink-soft); font-size: 11px; }
.path-text { font-size: 11px; }
.detail-path { margin-left: 8px; font-size: 11px; word-break: break-all; }
</style>
