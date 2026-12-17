import { queryOptions, useQuery } from '@tanstack/react-query'
import type { JobRepository } from '../../application/job-repository'
import type { JobSearchQuery } from '../../application/job-search-query'
import { useJobRepository } from './job-repository-context'

/** 職缺查詢的 query key；查詢條件任一改變就會重新查詢 */
export const jobKeys = {
  all: ['jobs'] as const,
  lists: () => [...jobKeys.all, 'list'] as const,
  list: (query: JobSearchQuery) => [...jobKeys.lists(), query] as const,
}

/** 查詢職缺的共用設定：清單、地圖、分頁筆數與存檔後的判斷都用同一個 key，共用快取 */
export function jobSearchOptions(repository: JobRepository, query: JobSearchQuery) {
  return queryOptions({
    queryKey: jobKeys.list(query),
    queryFn: ({ signal }) => repository.search(query, { signal }),
  })
}

export function useJobSearch(query: JobSearchQuery) {
  return useQuery(jobSearchOptions(useJobRepository(), query))
}
