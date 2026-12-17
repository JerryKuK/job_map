import { useMemo, type ReactNode } from 'react'
import { isSimulatingFailure } from '../../application/failure-simulation'
import type { JobSearchQuery } from '../../application/job-search-query'
import type { ViewedLocation } from '../../application/map-view'
import type { JobSelection } from '../jobs/job-selection'
import type { SearchCenter } from '../../application/search-center'
import type { Coordinates } from '../../domain/coordinates'
import { useBrowserServices } from '../browser-services'
import { useJobSearch } from '../jobs/job-cache'
import { useFailureSimulation } from '../test-panel/failure-simulation-context'
import { ReturnToMyLocationButton } from './ReturnToMyLocationButton'
import { toJobMarker } from './markers'
import { useMapCamera } from './use-map-camera'

interface JobMapPanelProps {
  readonly query: JobSearchQuery
  /** 目前的搜尋中心；換了（即使座標相同）地圖就移回搜尋範圍 */
  readonly searchCenter: SearchCenter
  /** 我的位置；無法定位時為 null */
  readonly myLocation: Coordinates | null
  /** 是否正在定位（定位中停用「回到我的位置」） */
  readonly locating: boolean
  readonly onReturnToMyLocation: () => void
  /** 選取的職缺；每次選取（新物件）地圖就移到該標記 */
  readonly selectedJob: JobSelection | null
  readonly onSelectJob: (jobId: string) => void
  /** 使用者拖曳地圖結束（供「搜尋此區域」） */
  readonly onUserMoveEnd: (center: Coordinates) => void
  /**
   * 浮在地圖上方正中的內容（例如工單 07 的「搜尋此區域」）。
   * 左上角在手機版是齒輪按鈕、右上角是地圖縮放控制項，這裡避開兩者。
   */
  readonly topOverlay?: ReactNode
  /** 要地圖移過去查看的位置（例如不在搜尋範圍內的新職缺）；換成新物件就移過去 */
  readonly viewedLocation: ViewedLocation | null
}

/** 地圖區塊：與清單共用同一個查詢結果（TanStack Query 快取），把職缺轉成標記交給地圖；填滿父層高度 */
export function JobMapPanel({
  query,
  searchCenter,
  myLocation,
  locating,
  onReturnToMyLocation,
  selectedJob,
  onSelectJob,
  onUserMoveEnd,
  topOverlay,
  viewedLocation,
}: JobMapPanelProps) {
  const { MapView } = useBrowserServices()
  const { data } = useJobSearch(query)
  const markers = useMemo(() => (data ? data.jobs.map(({ job }) => toJobMarker(job)) : []), [data])
  // 畫面頂端的「模擬失敗中」提示（約 20px 高）出現時往下讓開，不與地址搜尋框重疊
  const bannerShown = isSimulatingFailure(useFailureSimulation().settings)
  const camera = useMapCamera({
    searchCenter,
    radiusKm: query.radiusKm,
    selection: selectedJob,
    viewedLocation,
  })

  return (
    <div className="relative h-full w-full bg-slate-100">
      <MapView
        center={query.center}
        myLocation={myLocation}
        radiusKm={query.radiusKm}
        markers={markers}
        selectedJobId={selectedJob?.jobId ?? null}
        onSelectJob={onSelectJob}
        onUserMoveEnd={onUserMoveEnd}
        viewedLocation={viewedLocation}
        camera={camera}
      />
      {topOverlay && (
        <div
          className={`pointer-events-none absolute inset-x-16 flex justify-center *:pointer-events-auto ${
            bannerShown ? 'top-7' : 'top-3'
          }`}
        >
          {topOverlay}
        </div>
      )}
      {/*
        地圖右下角的浮動控制項：手機版位在底部面板正上方；桌面版往上讓出右下角的齒輪按鈕。
        bottom-8 讓出地圖底部的 Google 標誌與使用條款列。
      */}
      <div className="absolute right-3 bottom-8 flex flex-col items-end gap-2 md:bottom-20">
        <ReturnToMyLocationButton locating={locating} onClick={onReturnToMyLocation} />
      </div>
    </div>
  )
}
