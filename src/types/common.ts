export interface PageData<T> {
  items: T[]
  total: number
  page: number
  size: number
}

export interface PageQuery {
  page: number
  size: number
  keyword?: string
}
