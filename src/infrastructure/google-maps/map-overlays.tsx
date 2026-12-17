// 地圖上的搜尋範圍圓、我的位置標示，以及依搜尋中心、選取職缺移動地圖的元件（須放在 <Map> 內）
import {
  AdvancedMarker,
  AdvancedMarkerAnchorPoint,
  Circle,
  Pin,
  useMap,
} from '@vis.gl/react-google-maps'
import { useEffect, useRef, type RefObject } from 'react'
import type { JobMarker, JobSelection, MapFocus } from '../../application/map-view'
import type { Coordinates } from '../../domain/coordinates'

/**
 * 地圖目前的視野是誰決定的：搜尋範圍（SearchAreaFitter）、選取或前往查看的目標，或使用者拖曳。
 * 容器尺寸改變時，只有視野仍是搜尋範圍才重新縮放，避免把使用者正在看的標記或位置移走。
 */
export type CameraIntent = 'searchArea' | 'target' | 'user'

/** 選取職缺時至少拉近到這個縮放等級，讓聚合拆開、看得到該標記 */
const SELECTED_JOB_MIN_ZOOM = 17

export function SearchRadiusCircle({
  center,
  radiusKm,
}: {
  center: Coordinates
  radiusKm: number
}) {
  return (
    <Circle
      center={center}
      radius={radiusKm * 1000}
      strokeColor="#059669"
      strokeOpacity={0.9}
      strokeWeight={2}
      fillColor="#10b981"
      fillOpacity={0.08}
      clickable={false}
    />
  )
}

/**
 * 我的位置：白框藍點加淡藍光暈，與水滴形的職缺標記明顯不同；
 * 不加入聚合，也不可點選，永遠疊在職缺標記之下。
 */
export function MyLocationMarker({ location }: { location: Coordinates }) {
  return (
    <AdvancedMarker
      position={location}
      title="我的位置"
      anchorPoint={AdvancedMarkerAnchorPoint.CENTER}
      clickable={false}
      zIndex={0}
    >
      <div
        aria-label="我的位置"
        style={{
          width: 18,
          height: 18,
          borderRadius: 9999,
          background: '#2563eb',
          border: '3px solid #fff',
          boxShadow: '0 0 0 6px rgba(37, 99, 235, 0.25), 0 1px 3px rgba(0, 0, 0, 0.4)',
        }}
      />
    </AdvancedMarker>
  )
}

/** 緯度 1 度的長度（公里，近似值） */
const KM_PER_LAT_DEGREE = 111.32

/**
 * 搜尋中心或搜尋範圍改變時，讓地圖以搜尋中心為中心並縮放到剛好容納整個搜尋範圍圓。
 * 外接矩形以搜尋中心為中心對稱，fitBounds 後地圖中心即為搜尋中心。
 * 以物件是否換新判斷搜尋中心有沒有改變：座標相同但重新指定（「回到我的位置」）也要移回來。
 * 地圖容器尺寸改變（手機面板展開／收合、跨斷點）時，若視野仍是搜尋範圍就重新縮放。
 */
export function SearchAreaFitter({
  center,
  radiusKm,
  cameraIntentRef,
}: {
  center: Coordinates
  radiusKm: number
  cameraIntentRef: RefObject<CameraIntent>
}) {
  const map = useMap()
  useEffect(() => {
    if (!map) return
    const { lat, lng } = center
    const latDelta = radiusKm / KM_PER_LAT_DEGREE
    const lngDelta = radiusKm / (KM_PER_LAT_DEGREE * Math.cos((lat * Math.PI) / 180))
    const bounds = {
      north: lat + latDelta,
      south: lat - latDelta,
      east: lng + lngDelta,
      west: lng - lngDelta,
    }
    cameraIntentRef.current = 'searchArea'
    map.fitBounds(bounds, 0)

    const container = map.getDiv()
    let size = `${container.clientWidth}x${container.clientHeight}`
    let frame = 0
    const observer = new ResizeObserver(() => {
      const nextSize = `${container.clientWidth}x${container.clientHeight}`
      if (nextSize === size) return
      size = nextSize
      if (cameraIntentRef.current !== 'searchArea') return
      // 等這一輪版面變動結束再縮放，連續變動（例如拖動視窗）只縮放一次
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => map.fitBounds(bounds, 0))
    })
    observer.observe(container)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [map, center, radiusKm, cameraIntentRef])
  return null
}

/**
 * 每次選取（新的 selection 物件）就把地圖移到該標記一次，即使是同一筆。
 * 選取時標記可能還沒出現（例如切到「全部」分頁後才查到），等標記出現後再移過去。
 */
export function SelectedJobFollower({
  markers,
  selectedJob,
  cameraIntentRef,
}: {
  markers: readonly JobMarker[]
  selectedJob: JobSelection | null
  cameraIntentRef: RefObject<CameraIntent>
}) {
  const map = useMap()
  const target = markers.find((marker) => marker.id === selectedJob?.jobId)?.location
  // 已經移過去的那次選取；清單重新查詢等其他原因讓 effect 重跑時不再移動
  const followed = useRef<JobSelection | null>(null)
  useEffect(() => {
    if (!map || !selectedJob || !target || followed.current === selectedJob) return
    followed.current = selectedJob
    cameraIntentRef.current = 'target'
    map.panTo(target)
    if ((map.getZoom() ?? 0) < SELECTED_JOB_MIN_ZOOM) map.setZoom(SELECTED_JOB_MIN_ZOOM)
  }, [map, selectedJob, target, cameraIntentRef])
  return null
}

/** 「前往查看」的位置：以深色圖釘標示（可能在搜尋範圍外，不屬於清單中的職缺標記） */
export function FocusMarker({ focus }: { focus: MapFocus }) {
  return (
    <AdvancedMarker position={focus.location} title={focus.label} zIndex={2000}>
      <Pin background="#0f172a" borderColor="#ffffff" glyphColor="#ffffff" />
    </AdvancedMarker>
  )
}

/** 「前往查看」時把地圖移到該位置並拉近；以物件是否換新判斷，不改變搜尋中心與搜尋範圍圓 */
export function FocusFollower({
  focus,
  cameraIntentRef,
}: {
  focus: MapFocus | null
  cameraIntentRef: RefObject<CameraIntent>
}) {
  const map = useMap()
  useEffect(() => {
    if (!map || !focus) return
    cameraIntentRef.current = 'target'
    map.panTo(focus.location)
    if ((map.getZoom() ?? 0) < SELECTED_JOB_MIN_ZOOM - 2) map.setZoom(SELECTED_JOB_MIN_ZOOM - 2)
  }, [map, focus, cameraIntentRef])
  return null
}

/**
 * 選位置小地圖上的可拖動圖釘。位置從外部換新（例如重新選取地址）時把地圖移過去；
 * 使用者自己拖動的結果不移動地圖，讓圖釘停在放開的地方。
 */
export function PickerPin({
  location,
  onLocationChange,
}: {
  location: Coordinates
  onLocationChange: (location: Coordinates) => void
}) {
  const map = useMap()
  const draggedTo = useRef<Coordinates | null>(null)
  const { lat, lng } = location
  useEffect(() => {
    const dragged = draggedTo.current
    if (dragged && dragged.lat === lat && dragged.lng === lng) return
    map?.panTo({ lat, lng })
  }, [map, lat, lng])
  return (
    <AdvancedMarker
      position={location}
      title="職缺位置（可拖動）"
      draggable
      onDragEnd={(event) => {
        const position = event.latLng?.toJSON()
        if (!position) return
        draggedTo.current = position
        onLocationChange(position)
      }}
    >
      <Pin background="#059669" borderColor="#064e3b" glyphColor="#ffffff" scale={1.2} />
    </AdvancedMarker>
  )
}
