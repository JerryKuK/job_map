import type { JobWithDistance } from '../../domain/job-search'
import { EMPLOYMENT_TYPE_LABELS, formatDistance, formatSalaryRange } from './format'

const BADGE_STYLES = {
  fullTime: 'bg-blue-100 text-blue-800',
  partTime: 'bg-amber-100 text-amber-800',
} as const

export function JobListItem({ item }: { item: JobWithDistance }) {
  const { job, distanceKm } = item
  return (
    <li className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-slate-900">{job.title}</h2>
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
