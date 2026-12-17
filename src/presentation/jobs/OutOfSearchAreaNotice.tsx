interface OutOfSearchAreaNoticeProps {
  /** 提示文字，例如「已新增，但不在目前搜尋範圍內」 */
  readonly message: string
  /** 讓地圖移到該職缺 */
  readonly onView: () => void
  readonly onDismiss: () => void
}

/** 存檔後的職缺不在目前搜尋範圍內時的提示；搜尋中心與搜尋範圍維持不變 */
export function OutOfSearchAreaNotice({ message, onView, onDismiss }: OutOfSearchAreaNoticeProps) {
  return (
    <div
      role="status"
      className="flex w-full items-center gap-2 rounded-lg bg-slate-800 px-3 py-2 text-sm text-white shadow-lg"
    >
      <p className="mr-auto">{message}</p>
      <button
        type="button"
        onClick={onView}
        className="shrink-0 rounded px-2 py-1 font-medium text-emerald-300 hover:bg-slate-700"
      >
        前往查看
      </button>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="關閉提示"
        className="shrink-0 rounded px-2 py-1 text-slate-300 hover:bg-slate-700"
      >
        ✕
      </button>
    </div>
  )
}
