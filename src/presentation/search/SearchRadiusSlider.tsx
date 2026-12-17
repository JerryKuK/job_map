import { useId } from 'react'
import { MAX_SEARCH_RADIUS_KM, MIN_SEARCH_RADIUS_KM } from '../../domain/search-radius'

interface SearchRadiusSliderProps {
  readonly radiusKm: number
  readonly onChange: (radiusKm: number) => void
}

/** 調整搜尋範圍的滑桿，1 到 30 公里、每格 1 公里，旁邊顯示目前公里數 */
export function SearchRadiusSlider({ radiusKm, onChange }: SearchRadiusSliderProps) {
  const sliderId = useId()

  return (
    <div className="flex items-center gap-3">
      <label htmlFor={sliderId} className="shrink-0 text-sm font-medium text-slate-700">
        搜尋範圍
      </label>
      <input
        id={sliderId}
        type="range"
        min={MIN_SEARCH_RADIUS_KM}
        max={MAX_SEARCH_RADIUS_KM}
        step={1}
        value={radiusKm}
        onChange={(event) => onChange(Number(event.target.value))}
        className="w-full accent-sky-600"
      />
      <output htmlFor={sliderId} className="w-16 shrink-0 text-right text-sm tabular-nums">
        {radiusKm} 公里
      </output>
    </div>
  )
}
