interface SearchThisAreaButtonProps {
  readonly onClick: () => void
}

/** 「搜尋此區域」：拖曳地圖後出現，按下才把搜尋中心換成目前的地圖中心 */
export function SearchThisAreaButton({ onClick }: SearchThisAreaButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full bg-emerald-600 px-4 py-1.5 text-sm font-semibold text-white shadow-md hover:bg-emerald-700 focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:outline-none"
    >
      搜尋此區域
    </button>
  )
}
