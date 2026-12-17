import { useEffect, useRef } from 'react'
import type { JobWithDistance } from '../../domain/job-search'
import { EMPLOYMENT_TYPE_LABELS, formatDistance, formatSalaryRange } from './format'

const BADGE_STYLES = {
  fullTime: 'bg-blue-100 text-blue-800',
  partTime: 'bg-amber-100 text-amber-800',
} as const

interface JobListItemProps {
  readonly item: JobWithDistance
  /** 被選取時捲到可見處並以外框標示 */
  readonly selected?: boolean
  /** 點這一筆（職稱按鈕或卡片任一處）時呼叫；用來讓地圖移到該標記 */
  readonly onSelect?: (jobId: string) => void
}

export function JobListItem({ item, selected = false, onSelect }: JobListItemProps) {
  const { job, distanceKm } = item
  const ref = useRef<HTMLLIElement>(null)

  useEffect(() => {
    if (selected) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [selected])

  return (
    <li
      ref={ref}
      aria-current={selected ? 'true' : undefined}
      // 卡片任一處可點；鍵盤則透過職稱按鈕觸發（click 事件會冒泡到這裡）
      onClick={() => onSelect?.(job.id)}
      className={`scroll-my-2 cursor-pointer rounded-lg border bg-white p-4 shadow-sm ${
        selected ? 'border-blue-500 ring-2 ring-blue-500' : 'border-slate-200'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-slate-900">
            <button type="button" className="text-left hover:underline">
              {job.title}
            </button>
          </h2>
          <p className="truncate text-sm text-slate-600">{job.companyName}</p>
        </div>
        <span className="shrink-0 text-sm font-medium text-emerald-700">
          {formatDistance(distanceKm)}
        </span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {job.employmentTypes.map((type) => (
          <span
            key={type}
            className={`rounded px-2 py-0.5 text-xs font-medium ${BADGE_STYLES[type]}`}
          >
            {EMPLOYMENT_TYPE_LABELS[type]}
          </span>
        ))}
      </div>
      <div className="mt-2 space-y-0.5 text-sm text-slate-700">
        {job.salary.monthly && <p>{formatSalaryRange('月薪', job.salary.monthly)}</p>}
        {job.salary.hourly && <p>{formatSalaryRange('時薪', job.salary.hourly)}</p>}
      </div>
    </li>
  )
}
