interface ReturnToMyLocationButtonProps {
  /** 正在定位時停用，避免重複請求 */
  readonly locating: boolean
  readonly onClick: () => void
}

/** 「回到我的位置」：重新定位，把搜尋中心換回我的位置並讓地圖移過去 */
export function ReturnToMyLocationButton({ locating, onClick }: ReturnToMyLocationButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={locating}
      aria-busy={locating}
      className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-md ring-1 ring-slate-200 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-70"
    >
      {/* 與地圖上我的位置標示相同的藍點 */}
      <span
        aria-hidden="true"
        className="h-2.5 w-2.5 rounded-full bg-blue-600 ring-2 ring-blue-200"
      />
      回到我的位置
    </button>
  )
}
