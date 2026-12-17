import {
  EMPLOYMENT_COMBINATION_COLORS,
  EMPLOYMENT_COMBINATION_LABELS,
  EMPLOYMENT_COMBINATIONS,
} from '../employment-type-display'

/** 地圖標記顏色的圖例 */
export function MapLegend() {
  return (
    <ul aria-label="圖例" className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
      {EMPLOYMENT_COMBINATIONS.map((kind) => (
        <li key={kind} className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block h-3 w-3 rounded-full ring-1 ring-white"
            style={{ backgroundColor: EMPLOYMENT_COMBINATION_COLORS[kind] }}
          />
          <span>{EMPLOYMENT_COMBINATION_LABELS[kind]}</span>
        </li>
      ))}
      <li className="flex items-center gap-1.5">
        <span
          aria-hidden="true"
          className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-slate-800 text-[9px] font-semibold text-white"
        >
          n
        </span>
        <span>標記過密時聚合，數字為職缺筆數</span>
      </li>
    </ul>
  )
}
