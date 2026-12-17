import { useQuery } from '@tanstack/react-query'
import type { JobSearchQuery } from '../../application/job-search-query'
import { useJobRepository } from './job-repository-context'

/** 職缺查詢的 query key；查詢條件任一改變就會重新查詢 */
export const jobKeys = {
  all: ['jobs'] as const,
  lists: () => [...jobKeys.all, 'list'] as const,
  list: (query: JobSearchQuery) => [...jobKeys.lists(), query] as const,
}

export function useJobSearch(query: JobSearchQuery) {
  const repository = useJobRepository()
  return useQuery({
    queryKey: jobKeys.list(query),
    queryFn: ({ signal }) => repository.search(query, { signal }),
  })
}
