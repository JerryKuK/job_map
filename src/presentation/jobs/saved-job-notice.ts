// 新增或編輯存檔後，依 API 的查詢結果判斷該職缺是否出現在目前的清單；不會出現時以提示告知原因。
// 距離與篩選一律以 API 的結果為準，前端不自行重算（ADR 0001）
import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import type { JobSearchQuery } from '../../application/job-search-query'
import type { Job } from '../../domain/job'
import type { JobSearchResult } from '../../domain/job-search'
import { useJobRepository } from './job-repository-context'
import { jobSearchOptions } from './use-job-search'

/** 存檔的動作：決定提示的開頭是「已新增」或「已更新」 */
export type SaveAction = 'created' | 'updated'

/** 存檔後的職缺不在目前清單中的原因；不在搜尋範圍內優先於不符合目前分頁 */
export type SavedJobHiddenReason = 'outOfSearchArea' | 'filteredOut'

export interface SavedJob {
  readonly job: Job
  readonly action: SaveAction
  readonly reason: SavedJobHiddenReason
}

const includesJob = (result: JobSearchResult, job: Job) =>
  result.jobs.some((item) => item.job.id === job.id)

/**
 * 回傳一個判斷函式：職缺在查詢下不會出現在清單的原因，會出現時為 null。
 * 須在清單重新查詢完成後呼叫（存檔的 mutation 成功時已重新查詢）。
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

const ACTION_TEXT: Record<SaveAction, string> = { created: '已新增', updated: '已更新' }

const REASON_TEXT: Record<SavedJobHiddenReason, string> = {
  outOfSearchArea: '不在目前搜尋範圍內',
  filteredOut: '不符合目前分頁',
}

/** 例如「已更新，但不符合目前分頁」 */
export function savedJobNoticeMessage({ action, reason }: SavedJob): string {
  return `${ACTION_TEXT[action]}，但${REASON_TEXT[reason]}`
}
