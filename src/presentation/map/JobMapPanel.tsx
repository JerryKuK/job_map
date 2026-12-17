import { useMemo, type ReactNode } from 'react'
import type { JobSearchQuery } from '../../application/job-search-query'
import { useBrowserServices } from '../browser-services'
import { useJobSearch } from '../jobs/use-job-search'
import { toJobMarker } from './markers'

interface JobMapPanelProps {
  readonly query: JobSearchQuery
  readonly selectedJobId: string | null
  readonly onSelectJob: (jobId: string) => void
  /**
   * 浮在地圖上方正中的提示（例如工單 06 的「目前使用預設位置」、工單 07 的「搜尋此區域」）。
   * 左上角在手機版是齒輪按鈕、右上角是地圖縮放控制項，這裡避開兩者。
   */
  readonly topOverlay?: ReactNode
  /**
   * 浮在地圖右下角的按鈕（例如工單 06 的「回到我的位置」）。
   * 手機版位在底部面板正上方；桌面版往上讓出右下角的齒輪按鈕。
   */
  readonly floatingControls?: ReactNode
}

/** 地圖區塊：與清單共用同一個查詢結果（TanStack Query 快取），把職缺轉成標記交給地圖；填滿父層高度 */
export function JobMapPanel({
  query,
  selectedJobId,
  onSelectJob,
  topOverlay,
  floatingControls,
}: JobMapPanelProps) {
  const { MapView } = useBrowserServices()
  const { data } = useJobSearch(query)
  const markers = useMemo(() => (data ? data.jobs.map(({ job }) => toJobMarker(job)) : []), [data])

  return (
    <div className="relative h-full w-full bg-slate-100">
      <MapView
        center={query.center}
        radiusKm={query.radiusKm}
        markers={markers}
        selectedJobId={selectedJobId}
        onSelectJob={onSelectJob}
      />
      {topOverlay && (
        <div className="pointer-events-none absolute inset-x-16 top-3 flex justify-center *:pointer-events-auto">
          {topOverlay}
        </div>
      )}
      {floatingControls && (
        // bottom-8 讓出地圖底部的 Google 標誌與使用條款列
        <div className="absolute right-3 bottom-8 flex flex-col items-end gap-2 md:bottom-20">
          {floatingControls}
        </div>
      )}
    </div>
  )
}
