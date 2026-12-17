import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useJobRepository } from '../jobs/job-repository-context'
import { jobKeys } from '../jobs/use-job-search'

/** 經模擬 API 把職缺還原成初始資料；成功後重新查詢所有職缺相關資料，不做樂觀更新 */
export function useResetJobs() {
  const repository = useJobRepository()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => repository.resetAll(),
    // 回傳 Promise：清單重新查詢完成前 isPending 維持 true
    onSuccess: () => queryClient.invalidateQueries({ queryKey: jobKeys.all }),
  })
}
