import type { JobWithDistance } from '../../domain/job-search'
import {
  EMPLOYMENT_TYPE_BADGE_STYLES as BADGE_STYLES,
  EMPLOYMENT_TYPE_LABELS,
  formatDistance,
  formatSalaryRange,
} from './format'

interface JobListItemProps {
  readonly item: JobWithDistance
  /** 點這一筆時開啟詳情 */
  readonly onOpenDetail: () => void
}

export function JobListItem({ item, onOpenDetail }: JobListItemProps) {
  const { job, distanceKm } = item
  return (
    <li className="relative rounded-lg border border-slate-200 bg-white p-4 shadow-sm hover:border-slate-300">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-slate-900">
            {/* 按鈕以 after 偽元素撐滿整張卡片，點卡片任何地方都會開啟詳情 */}
            <button
              type="button"
              onClick={onOpenDetail}
              className="text-left after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-emerald-500"
            >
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
