import { useId } from 'react'
import type { SavedJobNoticeControl } from './use-job-browsing'

interface SavedJobNoticeProps {
  /** 提示文字（例如「已新增，但不在目前搜尋範圍內」）與「前往查看」、關閉兩個動作 */
  readonly notice: SavedJobNoticeControl
}

/**
 * 存檔後的職缺不在目前清單中時的提示：不在搜尋範圍內，或不符合目前分頁。
 * 搜尋中心、搜尋範圍與分頁都維持不變，由使用者按「前往查看」決定是否查看。
 */
export function SavedJobNotice({ notice }: SavedJobNoticeProps) {
  const messageId = useId()
  return (
    <div
      role="status"
      aria-labelledby={messageId}
      className="flex w-full items-center gap-2 rounded-lg bg-slate-800 px-3 py-2 text-sm text-white shadow-lg"
    >
      <p id={messageId} className="mr-auto">
        {notice.message}
      </p>
      <button
        type="button"
        onClick={notice.view}
        className="shrink-0 rounded px-2 py-1 font-medium text-emerald-300 hover:bg-slate-700"
      >
        前往查看
      </button>
      <button
        type="button"
        onClick={notice.dismiss}
        aria-label="關閉提示"
        className="shrink-0 rounded px-2 py-1 text-slate-300 hover:bg-slate-700"
      >
        ✕
      </button>
    </div>
  )
}
