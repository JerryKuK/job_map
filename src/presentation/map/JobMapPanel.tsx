import { useMemo } from 'react'
import type { JobSearchQuery } from '../../application/job-search-query'
import { useBrowserServices } from '../browser-services'
import { useJobSearch } from '../jobs/use-job-search'
import { MapLegend } from './MapLegend'
import { toJobMarker } from './markers'

interface JobMapPanelProps {
  readonly query: JobSearchQuery
  readonly selectedJobId: string | null
  readonly onSelectJob: (jobId: string) => void
}

/** 地圖區塊：與清單共用同一個查詢結果（TanStack Query 快取），把職缺轉成標記交給地圖 */
export function JobMapPanel({ query, selectedJobId, onSelectJob }: JobMapPanelProps) {
  const { MapView } = useBrowserServices()
  const { data } = useJobSearch(query)
  const markers = useMemo(() => (data ? data.jobs.map(({ job }) => toJobMarker(job)) : []), [data])

  return (
    <div className="space-y-2">
      <div className="h-80 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
        <MapView
          center={query.center}
          radiusKm={query.radiusKm}
          markers={markers}
          selectedJobId={selectedJobId}
          onSelectJob={onSelectJob}
        />
      </div>
      <MapLegend />
    </div>
  )
}
