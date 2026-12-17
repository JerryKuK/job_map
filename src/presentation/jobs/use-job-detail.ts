import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { JobNotFoundError } from '../../application/errors'
import type { Job, JobDraft } from '../../domain/job'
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

/** 新增職缺；成功後重新查詢清單（完成前 isPending 維持 true），不做樂觀更新 */
export function useCreateJob() {
  const repository = useJobRepository()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (draft: JobDraft) => repository.create(draft),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: jobKeys.lists() }),
  })
}

/** 更新職缺；成功後重新查詢清單與這筆的詳情（完成前 isPending 維持 true），不做樂觀更新 */
export function useUpdateJob() {
  const repository = useJobRepository()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, draft }: { id: string; draft: JobDraft }) => repository.update(id, draft),
    onSuccess: (job) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: jobKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: jobDetailKey(job.id) }),
      ]),
  })
}

/** 刪除職缺；成功（或職缺早已不存在）後重新查詢清單，不做樂觀更新 */
export function useDeleteJob() {
  const repository = useJobRepository()
  const queryClient = useQueryClient()
  const refetchLists = () => queryClient.invalidateQueries({ queryKey: jobKeys.lists() })
  return useMutation({
    mutationFn: (id: string) => repository.delete(id),
    // 回傳 Promise：清單重新查詢完成前 isPending 維持 true
    onSuccess: refetchLists,
    onError: (error) => (error instanceof JobNotFoundError ? refetchLists() : undefined),
  })
}
