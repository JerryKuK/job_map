// 新增或編輯存檔後，判斷該職缺是否出現在目前的清單；不會出現時要以提示告知原因
import type { JobSearchQuery } from '../../application/job-search-query'
import type { Job } from '../../domain/job'
import { isWithinSearchArea, matchesEmploymentFilter } from '../../domain/job-search'

/** 存檔的動作：決定提示的開頭是「已新增」或「已更新」 */
export type SaveAction = 'created' | 'updated'

/** 存檔後的職缺不在目前清單中的原因；不在搜尋範圍內優先於不符合目前分頁 */
export type SavedJobHiddenReason = 'outOfSearchArea' | 'filteredOut'

export interface SavedJobNotice {
  readonly job: Job
  readonly action: SaveAction
  readonly reason: SavedJobHiddenReason
}

/** 職缺在目前查詢下不會出現在清單的原因；會出現時回傳 null */
export function hiddenReasonOf(job: Job, query: JobSearchQuery): SavedJobHiddenReason | null {
  if (!isWithinSearchArea(job.location, query)) return 'outOfSearchArea'
  if (!matchesEmploymentFilter(job, query.employmentFilter)) return 'filteredOut'
  return null
}

const ACTION_TEXT: Record<SaveAction, string> = { created: '已新增', updated: '已更新' }

const REASON_TEXT: Record<SavedJobHiddenReason, string> = {
  outOfSearchArea: '不在目前搜尋範圍內',
  filteredOut: '不符合目前分頁',
}

/** 例如「已更新，但不符合目前分頁」 */
export function savedJobNoticeMessage({ action, reason }: SavedJobNotice): string {
  return `${ACTION_TEXT[action]}，但${REASON_TEXT[reason]}`
}
