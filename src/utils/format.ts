/** 时间展示工具：接口返回 UTC 时间（带 Z/偏移），这里统一转成浏览器本地时区。 */

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

export function formatDateTime(value?: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  )
}

/** 毫秒数展示：超过 1s 用 s，否则 ms。 */
export function formatDuration(value?: number | null): string {
  if (value === null || value === undefined) return '—'
  return value >= 1000 ? `${(value / 1000).toFixed(2)} s` : `${value} ms`
}
