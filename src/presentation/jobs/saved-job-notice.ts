// 存檔後提示：職缺存好了，但不會出現在目前的清單中。判斷原因，並組出提示的文字。
import { useCallback } from 'react'
import type { JobSearchQuery } from '../../application/job-search-query'
import type { Job } from '../../domain/job'
import type { JobSearchResult } from '../../domain/job-search'
import { useJobSearchReader } from './job-cache'

/** 存檔後的職缺不在目前清單中的原因；不在搜尋範圍內優先於不符合目前分頁 */
export type SavedJobHiddenReason = 'outOfSearchArea' | 'filteredOut'

const includesJob = (result: JobSearchResult, job: Job) =>
  result.jobs.some((item) => item.job.id === job.id)

/**
 * 回傳一個判斷函式：存檔後的職缺在查詢下不會出現在清單的原因，會出現時為 null。
 * 在新增、更新成功後呼叫，此時清單已重新查詢（見 job-cache.ts 檔頭的不變條件）。
 * - 目前清單含該職缺 → null
 * - 否則看同一搜尋中心與搜尋範圍下「全部」分頁的結果：含該職缺 → 不符合目前分頁，不含 → 不在搜尋範圍內
 */
export function useSavedJobHiddenReason() {
  const reader = useJobSearchReader()
  return useCallback(
    async (job: Job, query: JobSearchQuery): Promise<SavedJobHiddenReason | null> => {
      // 目前清單剛重新查詢過，直接用快取
      if (includesJob(await reader.cached(query), job)) return null
      if (query.employmentFilter === 'all') return 'outOfSearchArea'
      try {
        // 「全部」分頁的快取可能是存檔前的舊資料，一律重新查詢
        const all = await reader.latest({ ...query, employmentFilter: 'all' })
        return includesJob(all, job) ? 'filteredOut' : 'outOfSearchArea'
      } catch {
        // 查不到就無法分辨原因；存檔本身已成功，以較保守的「不在搜尋範圍內」提示
        return 'outOfSearchArea'
      }
    },
    [reader],
  )
}

/** 存檔的動作：決定提示的開頭是「已新增」或「已更新」 */
export type SaveAction = 'created' | 'updated'

export interface SavedJob {
  readonly job: Job
  readonly action: SaveAction
  readonly reason: SavedJobHiddenReason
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
