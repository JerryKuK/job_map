import { useMemo, type ReactNode } from 'react'
import type { JobSearchQuery } from '../../application/job-search-query'
import type { Coordinates } from '../../domain/coordinates'
import { useBrowserServices } from '../browser-services'
import { useJobSearch } from '../jobs/use-job-search'
import { MapLegend } from './MapLegend'
import { ReturnToMyLocationButton } from './ReturnToMyLocationButton'
import { SearchThisAreaButton } from './SearchThisAreaButton'
import { toJobMarker } from './markers'

interface JobMapPanelProps {
  readonly query: JobSearchQuery
  /** 我的位置；無法定位時為 null */
  readonly myLocation: Coordinates | null
  /** 是否正在定位（定位中停用「回到我的位置」） */
  readonly locating: boolean
  readonly onReturnToMyLocation: () => void
  readonly selectedJobId: string | null
  readonly onSelectJob: (jobId: string) => void
  /** 使用者拖曳地圖結束 */
  readonly onUserMoveEnd: (center: Coordinates) => void
  /** 拖曳過地圖且尚未套用時顯示「搜尋此區域」 */
  readonly canSearchThisArea: boolean
  readonly onSearchThisArea: () => void
  /** 疊在地圖左上角、「回到我的位置」上方的搜尋控制項（地址搜尋框） */
  readonly searchControl?: ReactNode
}

/** 地圖區塊：與清單共用同一個查詢結果（TanStack Query 快取），把職缺轉成標記交給地圖 */
export function JobMapPanel({
  query,
  myLocation,
  locating,
  onReturnToMyLocation,
  selectedJobId,
  onSelectJob,
  onUserMoveEnd,
  canSearchThisArea,
  onSearchThisArea,
  searchControl,
}: JobMapPanelProps) {
  const { MapView } = useBrowserServices()
  const { data } = useJobSearch(query)
  const markers = useMemo(() => (data ? data.jobs.map(({ job }) => toJobMarker(job)) : []), [data])

  return (
    <div className="space-y-2">
      <div className="relative h-80 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
        <MapView
          center={query.center}
          myLocation={myLocation}
          radiusKm={query.radiusKm}
          markers={markers}
          selectedJobId={selectedJobId}
          onSelectJob={onSelectJob}
          onUserMoveEnd={onUserMoveEnd}
        />
        {/* 疊在地圖左上角；右上是地圖的縮放控制項，留出寬度避免重疊 */}
        <div className="absolute top-3 left-3 z-10 flex w-[min(20rem,calc(100%-5rem))] flex-col items-start gap-2">
          {searchControl}
          <ReturnToMyLocationButton locating={locating} onClick={onReturnToMyLocation} />
        </div>
        {canSearchThisArea && (
          <div className="absolute bottom-4 left-1/2 z-10 -translate-x-1/2">
            <SearchThisAreaButton onClick={onSearchThisArea} />
          </div>
        )}
      </div>
      <MapLegend />
    </div>
  )
}
