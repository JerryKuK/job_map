import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { JobSearchQuery } from '../../application/job-search-query'
import { EMPLOYMENT_FILTERS, type EmploymentFilter } from '../../domain/job-search'
import { useJobRepository } from './job-repository-context'
import { jobKeys } from './use-job-search'

const FILTER_LABELS: Record<EmploymentFilter, string> = {
  all: '全部',
  fullTime: '正職',
  partTime: '打工',
}

/**
 * 各分頁的筆數（由 API 回傳）。與清單共用同一個 query key，不會多發請求；
 * 但這個 observer 在新查詢載入時保留上一份結果，切換分頁時筆數才不會閃掉。
 */
function useEmploymentFilterCounts(query: JobSearchQuery) {
  const repository = useJobRepository()
  const { data } = useQuery({
    queryKey: jobKeys.list(query),
    queryFn: ({ signal }) => repository.search(query, { signal }),
    placeholderData: keepPreviousData,
  })
  return data?.counts
}

interface EmploymentTabsProps {
  readonly query: JobSearchQuery
  readonly onChange: (filter: EmploymentFilter) => void
}

/** 「全部／正職／打工」僱用類型分頁，標籤附上目前搜尋中心與搜尋範圍下的筆數 */
export function EmploymentTabs({ query, onChange }: EmploymentTabsProps) {
  const counts = useEmploymentFilterCounts(query)

  return (
    <div role="tablist" aria-label="僱用類型" className="mb-3 flex gap-2 md:mb-4">
      {EMPLOYMENT_FILTERS.map((filter) => {
        const selected = filter === query.employmentFilter
        return (
          <button
            key={filter}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(filter)}
            className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              selected
                ? 'bg-emerald-600 text-white'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
            }`}
          >
            <span>{FILTER_LABELS[filter]}</span>{' '}
            {counts && (
              <span
                className={`rounded-full px-1.5 text-xs tabular-nums ${
                  selected ? 'bg-white/20' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {counts[filter]}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
