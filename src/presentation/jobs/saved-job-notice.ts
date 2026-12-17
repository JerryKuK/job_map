// 存檔後提示的文字：職缺存好了，但不會出現在目前的清單中
import type { Job } from '../../domain/job'
import type { SavedJobHiddenReason } from './job-cache'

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
