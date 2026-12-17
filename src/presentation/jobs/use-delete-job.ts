import { useMutation, useQueryClient } from '@tanstack/react-query'
import { JobNotFoundError } from '../../application/errors'
import { useJobRepository } from './job-repository-context'
import { jobKeys } from './use-job-search'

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
