// 地圖上的搜尋範圍圓、我的位置標示、「前往查看」圖釘，以及依 camera 指令移動地圖的元件（須放在 <Map> 內）
import {
  AdvancedMarker,
  AdvancedMarkerAnchorPoint,
  Circle,
  Pin,
  useMap,
} from '@vis.gl/react-google-maps'
import { useEffect, useRef, type RefObject } from 'react'
import type { CameraMove, JobMarker, ViewedLocation } from '../../application/map-view'
import type { Coordinates } from '../../domain/coordinates'

/**
 * 地圖目前的視野是怎麼來的：縮放到搜尋範圍、移到某個點（選取的職缺或查看的位置），或使用者拖曳。
 * 容器尺寸改變時，只有視野仍是搜尋範圍才重新縮放，避免把使用者正在看的標記或位置移走。
 */
export type CurrentView = 'searchArea' | 'point' | 'userDragged'

/** 選取職缺時至少拉近到這個縮放等級，讓聚合拆開、看得到該標記 */
const SELECTED_JOB_MIN_ZOOM = 17

/**
 * camera 指令要地圖去哪：搜尋範圍，或某個點與至少的縮放等級。
 * 移到職缺時標記可能還沒出現（例如切到「全部」分頁後才查到），此時為 null，等它出現再移。
 */
function destinationOf(
  camera: CameraMove,
  markers: readonly JobMarker[],
  viewedLocation: ViewedLocation | null,
): 'searchArea' | { readonly location: Coordinates; readonly minZoom: number } | null {
  switch (camera.to) {
    case 'searchArea':
      return 'searchArea'
    case 'job': {
      const location = markers.find((marker) => marker.id === camera.jobId)?.location
      return location ? { location, minZoom: SELECTED_JOB_MIN_ZOOM } : null
    }
    case 'viewedLocation':
      return viewedLocation
        ? { location: viewedLocation.location, minZoom: SELECTED_JOB_MIN_ZOOM - 2 }
        : null
  }
}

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

/** 以搜尋中心為中心、剛好容納搜尋範圍圓的外接矩形；以它 fitBounds 後地圖中心即為搜尋中心 */
function searchAreaBounds({ lat, lng }: Coordinates, radiusKm: number) {
  const latDelta = radiusKm / KM_PER_LAT_DEGREE
  const lngDelta = radiusKm / (KM_PER_LAT_DEGREE * Math.cos((lat * Math.PI) / 180))
  return {
    north: lat + latDelta,
    south: lat - latDelta,
    east: lng + lngDelta,
    west: lng - lngDelta,
  }
}

/**
 * 依 camera 指令移動地圖，每個指令（seq）只執行一次：
 * - searchArea：縮放到剛好容納搜尋範圍圓
 * - job：移到該職缺的標記並拉近；下指令時標記可能還沒出現（例如切到「全部」分頁後才查到），等它出現再移
 * - viewedLocation：移到「前往查看」的位置並拉近
 * 地圖容器尺寸改變（手機面板展開／收合、跨斷點）時，若視野仍是搜尋範圍就重新縮放；
 * 視野是選取的職缺、查看的位置或使用者拖曳的結果時不動，避免把使用者正在看的東西移走。
 */
export function CameraController({
  camera,
  center,
  radiusKm,
  markers,
  viewedLocation,
  currentViewRef,
}: {
  camera: CameraMove
  center: Coordinates
  radiusKm: number
  markers: readonly JobMarker[]
  viewedLocation: ViewedLocation | null
  currentViewRef: RefObject<CurrentView>
}) {
  const map = useMap()
  const destination = destinationOf(camera, markers, viewedLocation)
  // 已執行過的指令；查詢結果更新等其他原因讓 effect 重跑時不再移動
  const executed = useRef<number | null>(null)

  useEffect(() => {
    if (!map || executed.current === camera.seq) return
    if (!destination) return
    if (destination === 'searchArea') {
      currentViewRef.current = 'searchArea'
      map.fitBounds(searchAreaBounds(center, radiusKm), 0)
    } else {
      currentViewRef.current = 'point'
      map.panTo(destination.location)
      if ((map.getZoom() ?? 0) < destination.minZoom) map.setZoom(destination.minZoom)
    }
    executed.current = camera.seq
  }, [map, camera.seq, destination, center, radiusKm, currentViewRef])

  useEffect(() => {
    if (!map) return
    const container = map.getDiv()
    let size = `${container.clientWidth}x${container.clientHeight}`
    let frame = 0
    const observer = new ResizeObserver(() => {
      const nextSize = `${container.clientWidth}x${container.clientHeight}`
      if (nextSize === size) return
      size = nextSize
      if (currentViewRef.current !== 'searchArea') return
      // 等這一輪版面變動結束再縮放，連續變動（例如拖動視窗）只縮放一次
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => map.fitBounds(searchAreaBounds(center, radiusKm), 0))
    })
    observer.observe(container)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [map, center, radiusKm, currentViewRef])
  return null
}

/** 「前往查看」的位置：以深色圖釘標示（可能在搜尋範圍外，不屬於清單中的職缺標記） */
export function ViewedLocationMarker({ viewedLocation }: { viewedLocation: ViewedLocation }) {
  return (
    <AdvancedMarker position={viewedLocation.location} title={viewedLocation.label} zIndex={2000}>
      <Pin background="#0f172a" borderColor="#ffffff" glyphColor="#ffffff" />
    </AdvancedMarker>
  )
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
