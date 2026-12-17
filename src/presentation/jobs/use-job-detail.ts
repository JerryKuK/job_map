import { useQuery } from '@tanstack/react-query'
import type { Job } from '../../domain/job'
import { useJobRepository } from './job-repository-context'
import { jobKeys } from './use-job-search'

/** 單筆職缺的 query key */
export const jobDetailKey = (id: string) => [...jobKeys.all, 'detail', id] as const

/** 取得單筆職缺；在 API 回應前先顯示清單帶過來的內容 */
export function useJobDetail(job: Job) {
  const repository = useJobRepository()
  return useQuery({
    queryKey: jobDetailKey(job.id),
    queryFn: ({ signal }) => repository.getById(job.id, { signal }),
    placeholderData: job,
  })
}
