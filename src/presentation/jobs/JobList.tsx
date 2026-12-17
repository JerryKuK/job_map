import { useState } from 'react'
import type { JobSearchQuery } from '../../application/job-search-query'
import type { Job } from '../../domain/job'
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

/** 依查詢條件顯示職缺清單（載入中、查無職缺、清單三種狀態） */
export function JobList({ query }: { query: JobSearchQuery }) {
  const { data, isPending, isError } = useJobSearch(query)
  const [detailJob, setDetailJob] = useState<Job | null>(null)

  if (isPending) return <LoadingState />
  // 失敗的分類與重試畫面由工單 13 處理，這裡先給最基本的提示
  if (isError) return <p className="text-sm text-red-700">無法載入職缺</p>
  if (data.jobs.length === 0) return <EmptyState />

  return (
    <>
      <ul aria-label="職缺清單" className="space-y-3">
        {data.jobs.map((item) => (
          <JobListItem key={item.job.id} item={item} onOpenDetail={() => setDetailJob(item.job)} />
        ))}
      </ul>
      {detailJob && <JobDetailDialog job={detailJob} onClose={() => setDetailJob(null)} />}
    </>
  )
}
