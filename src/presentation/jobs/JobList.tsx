import { useState } from 'react'
import type { JobSearchQuery } from '../../application/job-search-query'
import type { JobSelection } from '../../application/map-view'
import type { Job } from '../../domain/job'
import { LoadErrorState } from '../errors/LoadErrorState'
import { JobDetailDialog } from './JobDetailDialog'
import { JobListItem } from './JobListItem'
import { useJobSearch } from './use-job-search'

function LoadingState() {
  return (
    <div role="status" aria-label="載入中" className="space-y-3">
      <p className="text-sm text-slate-500">載入中…</p>
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="h-24 animate-pulse rounded-lg bg-slate-200" />
      ))}
    </div>
  )
}

function EmptyState() {
  return (
    <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center">
      <p className="text-lg font-semibold text-slate-700">查無職缺</p>
      <p className="mt-1 text-sm text-slate-500">搜尋範圍內目前沒有職缺</p>
    </div>
  )
}

interface JobListProps {
  readonly query: JobSearchQuery
  /** 與地圖共用的選取狀態（由 App 持有）：被選取的一筆會捲到可見處並標示；每次選取都會重新捲動 */
  readonly selectedJob?: JobSelection | null
  /** 點清單某一筆時呼叫（同時開啟詳情），讓地圖移到該標記 */
  readonly onSelectJob?: (jobId: string) => void
  /** 在詳情中編輯存檔成功後呼叫；回傳該職缺是否仍在目前清單中，不在時關閉詳情讓提示露出 */
  readonly onJobUpdated?: (job: Job) => Promise<boolean>
  /** 在詳情中刪除成功後呼叫 */
  readonly onJobDeleted?: (jobId: string) => void
}

/** 依查詢條件顯示職缺清單（載入中、讀取失敗、查無職缺、清單四種狀態） */
export function JobList({
  query,
  selectedJob = null,
  onSelectJob,
  onJobUpdated,
  onJobDeleted,
}: JobListProps) {
  const { data, isPending, error, refetch, isFetching } = useJobSearch(query)
  const [detailJob, setDetailJob] = useState<Job | null>(null)

  if (isPending) return <LoadingState />
  if (error) {
    return <LoadErrorState error={error} onRetry={() => void refetch()} retrying={isFetching} />
  }
  if (data.jobs.length === 0) return <EmptyState />

  return (
    <>
      <ul aria-label="職缺清單" className="space-y-3">
        {data.jobs.map((item) => (
          <JobListItem
            key={item.job.id}
            item={item}
            selection={item.job.id === selectedJob?.jobId ? selectedJob : null}
            onOpenDetail={() => {
              setDetailJob(item.job)
              onSelectJob?.(item.job.id)
            }}
          />
        ))}
      </ul>
      {detailJob && (
        <JobDetailDialog
          job={detailJob}
          onClose={() => setDetailJob(null)}
          onDeleted={onJobDeleted}
          onUpdated={async (job) => {
            const stillListed = (await onJobUpdated?.(job)) ?? true
            if (!stillListed) setDetailJob(null)
          }}
        />
      )}
    </>
  )
}
