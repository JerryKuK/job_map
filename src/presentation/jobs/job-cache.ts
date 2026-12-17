// 職缺快取：查詢、取得單筆、新增、更新、刪除、重設資料，以及每種寫入後要重新查詢哪些資料。
//
// 寫入的不變條件：重新查詢完成後才算成功。onSuccess 回傳 Promise，所以
// - isPending 一直維持到清單更新完，按鈕的「儲存中…」不會提早消失
// - 呼叫端傳給 mutate 的 onSuccess 在那之後才執行，回呼裡讀到的清單一定是存檔後的結果
// 一律不做樂觀更新：距離與篩選以 API 的結果為準（ADR 0001）。
import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
  type QueryKey,
} from '@tanstack/react-query'
import { useCallback } from 'react'
import { JobNotFoundError } from '../../application/errors'
import type { JobRepository } from '../../application/job-repository'
import type { JobSearchQuery } from '../../application/job-search-query'
import type { Job, JobDraft } from '../../domain/job'
import type { JobSearchResult } from '../../domain/job-search'
import { useJobRepository } from './job-repository-context'

const jobKeys = {
  all: ['jobs'] as const,
  lists: () => [...jobKeys.all, 'list'] as const,
  // 查詢條件任一改變就是另一份快取
  list: (query: JobSearchQuery) => [...jobKeys.lists(), query] as const,
  detail: (id: string) => [...jobKeys.all, 'detail', id] as const,
}

// 清單、地圖、分頁筆數與存檔後的判斷都用同一個 key，共用快取、不重複發請求
function jobSearchOptions(repository: JobRepository, query: JobSearchQuery) {
  return queryOptions({
    queryKey: jobKeys.list(query),
    queryFn: ({ signal }) => repository.search(query, { signal }),
  })
}

/** 等指定的資料都重新查詢完 */
function refetch(queryClient: QueryClient, keys: readonly QueryKey[]) {
  return Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })))
}

interface JobSearchOptions {
  /** 新查詢載入時保留上一份結果（例如分頁筆數，切換分頁時才不會閃掉） */
  readonly keepPrevious?: boolean
}

/** 依查詢條件查詢職缺 */
export function useJobSearch(
  query: JobSearchQuery,
  { keepPrevious = false }: JobSearchOptions = {},
) {
  return useQuery({
    ...jobSearchOptions(useJobRepository(), query),
    placeholderData: keepPrevious ? keepPreviousData : undefined,
  })
}

/** 取得單筆職缺；在 API 回應前先顯示清單帶過來的內容 */
export function useJobDetail(job: Job) {
  const repository = useJobRepository()
  return useQuery({
    queryKey: jobKeys.detail(job.id),
    queryFn: ({ signal }) => repository.getById(job.id, { signal }),
    placeholderData: job,
  })
}

/** 新增職缺；成功後重新查詢清單 */
export function useCreateJob() {
  const repository = useJobRepository()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (draft: JobDraft) => repository.create(draft),
    onSuccess: () => refetch(queryClient, [jobKeys.lists()]),
  })
}

/** 更新職缺；成功後重新查詢清單與這筆的詳情 */
export function useUpdateJob() {
  const repository = useJobRepository()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, draft }: { id: string; draft: JobDraft }) => repository.update(id, draft),
    onSuccess: (job) => refetch(queryClient, [jobKeys.lists(), jobKeys.detail(job.id)]),
  })
}

/**
 * 刪除職缺；成功、或職缺早已不存在時，重新查詢清單。成功時在重新查詢完後呼叫 onDeleted；
 * onDeleted 掛在 mutation 本身：刪除途中呼叫端卸載（例如詳情被關掉）也照樣會呼叫。
 */
export function useDeleteJob(onDeleted?: (jobId: string) => void) {
  const repository = useJobRepository()
  const queryClient = useQueryClient()
  const refetchLists = () => refetch(queryClient, [jobKeys.lists()])
  return useMutation({
    mutationFn: (id: string) => repository.delete(id),
    onSuccess: async (_, id) => {
      await refetchLists()
      onDeleted?.(id)
    },
    onError: (error) => (error instanceof JobNotFoundError ? refetchLists() : undefined),
  })
}

/**
 * 經模擬 API 把職缺還原成初始資料；成功後重新查詢所有職缺相關資料，再呼叫 onReset。
 * onReset 掛在 mutation 本身：重設途中關掉測試面板（呼叫端卸載）也照樣會呼叫。
 */
export function useResetJobs(onReset?: () => void) {
  const repository = useJobRepository()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => repository.resetAll(),
    onSuccess: async () => {
      await refetch(queryClient, [jobKeys.all])
      onReset?.()
    },
  })
}

/** 存檔後的職缺不在目前清單中的原因；不在搜尋範圍內優先於不符合目前分頁 */
export type SavedJobHiddenReason = 'outOfSearchArea' | 'filteredOut'

const includesJob = (result: JobSearchResult, job: Job) =>
  result.jobs.some((item) => item.job.id === job.id)

/**
 * 回傳一個判斷函式：存檔後的職缺在查詢下不會出現在清單的原因，會出現時為 null。
 * 在新增、更新的 mutate 的 onSuccess 裡呼叫，此時清單已重新查詢（見檔頭的不變條件）。
 * - 目前清單含該職缺 → null
 * - 否則看同一搜尋中心與搜尋範圍下「全部」分頁的結果：含該職缺 → 不符合目前分頁，不含 → 不在搜尋範圍內
 */
export function useSavedJobHiddenReason() {
  const repository = useJobRepository()
  const queryClient = useQueryClient()
  return useCallback(
    async (job: Job, query: JobSearchQuery): Promise<SavedJobHiddenReason | null> => {
      // 目前清單剛重新查詢過，直接用快取；沒有快取時才查詢
      const current = await queryClient.ensureQueryData(jobSearchOptions(repository, query))
      if (includesJob(current, job)) return null
      if (query.employmentFilter === 'all') return 'outOfSearchArea'
      try {
        // 「全部」分頁的快取可能是存檔前的舊資料，一律重新查詢
        const all = await queryClient.fetchQuery(
          jobSearchOptions(repository, { ...query, employmentFilter: 'all' }),
        )
        return includesJob(all, job) ? 'filteredOut' : 'outOfSearchArea'
      } catch {
        // 查不到就無法分辨原因；存檔本身已成功，以較保守的「不在搜尋範圍內」提示
        return 'outOfSearchArea'
      }
    },
    [queryClient, repository],
  )
}
