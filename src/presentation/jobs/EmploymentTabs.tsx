import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import type { JobSearchQuery } from '../../application/job-search-query'
import { EMPLOYMENT_FILTERS, type EmploymentFilter } from '../../domain/job-search'
import { EMPLOYMENT_FILTER_LABELS } from '../employment-type-display'
import { useJobRepository } from './job-repository-context'
import { jobSearchOptions } from './use-job-search'

/**
 * 各分頁的筆數（由 API 回傳）。與清單共用同一個 query key，不會多發請求；
 * 但這個 observer 在新查詢載入時保留上一份結果，切換分頁時筆數才不會閃掉。
 */
function useEmploymentFilterCounts(query: JobSearchQuery) {
  const { data } = useQuery({
    ...jobSearchOptions(useJobRepository(), query),
    placeholderData: keepPreviousData,
  })
  return data?.counts
}

const tabId = (idPrefix: string, filter: EmploymentFilter) => `${idPrefix}-tab-${filter}`
const panelId = (idPrefix: string) => `${idPrefix}-panel`

interface EmploymentTabsProps {
  readonly query: JobSearchQuery
  readonly onChange: (filter: EmploymentFilter) => void
  /** 分頁與分頁內容（EmploymentTabPanel）互相關聯用的 id 前綴，兩邊須相同 */
  readonly idPrefix: string
}

/**
 * 「全部／正職／打工」僱用類型分頁，標籤附上目前搜尋中心與搜尋範圍下的筆數。
 * 依 WAI-ARIA 分頁模式：只有選取中的分頁可用 Tab 進入，左右方向鍵（與 Home／End）切換分頁。
 */
export function EmploymentTabs({ query, onChange, idPrefix }: EmploymentTabsProps) {
  const counts = useEmploymentFilterCounts(query)
  const tabRefs = useRef<Partial<Record<EmploymentFilter, HTMLButtonElement | null>>>({})

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = EMPLOYMENT_FILTERS.indexOf(query.employmentFilter)
    const last = EMPLOYMENT_FILTERS.length - 1
    const nextIndex = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key]
    if (nextIndex === undefined) return
    event.preventDefault()
    const next = EMPLOYMENT_FILTERS[nextIndex]
    onChange(next)
    tabRefs.current[next]?.focus()
  }

  return (
    <div
      role="tablist"
      aria-label="僱用類型"
      onKeyDown={handleKeyDown}
      className="mb-3 flex gap-2 md:mb-4"
    >
      {EMPLOYMENT_FILTERS.map((filter) => {
        const selected = filter === query.employmentFilter
        return (
          <button
            key={filter}
            ref={(element) => {
              tabRefs.current[filter] = element
            }}
            id={tabId(idPrefix, filter)}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={panelId(idPrefix)}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(filter)}
            className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              selected
                ? 'bg-emerald-600 text-white'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
            }`}
          >
            <span>{EMPLOYMENT_FILTER_LABELS[filter]}</span>{' '}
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

interface EmploymentTabPanelProps {
  readonly idPrefix: string
  /** 目前選取的分頁；分頁內容以它的標籤為名稱 */
  readonly filter: EmploymentFilter
  readonly children: ReactNode
}

/** 分頁內容：包住依目前分頁查詢的職缺清單，與 EmploymentTabs 以 id 互相關聯 */
export function EmploymentTabPanel({ idPrefix, filter, children }: EmploymentTabPanelProps) {
  return (
    <div role="tabpanel" id={panelId(idPrefix)} aria-labelledby={tabId(idPrefix, filter)}>
      {children}
    </div>
  )
}
