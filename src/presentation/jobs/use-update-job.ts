import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { JobDraft } from '../../domain/job'
import { useJobRepository } from './job-repository-context'
import { jobDetailKey } from './use-job-detail'
import { jobKeys } from './use-job-search'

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
