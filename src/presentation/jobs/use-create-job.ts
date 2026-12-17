import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { JobDraft } from '../../domain/job'
import { useJobRepository } from './job-repository-context'
import { jobKeys } from './use-job-search'

/** 新增職缺；成功後重新查詢清單（完成前 isPending 維持 true），不做樂觀更新 */
export function useCreateJob() {
  const repository = useJobRepository()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (draft: JobDraft) => repository.create(draft),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: jobKeys.lists() }),
  })
}
