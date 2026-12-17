// 地圖上的搜尋範圍圓，以及依搜尋中心、選取職缺移動地圖的元件（須放在 <Map> 內）
import { Circle, useMap } from '@vis.gl/react-google-maps'
import { useEffect } from 'react'
import type { JobMarker } from '../../application/map-view'
import type { Coordinates } from '../../domain/coordinates'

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

/** 緯度 1 度的長度（公里，近似值） */
const KM_PER_LAT_DEGREE = 111.32

/**
 * 搜尋中心或搜尋範圍改變時，讓地圖以搜尋中心為中心並縮放到剛好容納整個搜尋範圍圓。
 * 外接矩形以搜尋中心為中心對稱，fitBounds 後地圖中心即為搜尋中心。
 */
export function SearchAreaFitter({ center, radiusKm }: { center: Coordinates; radiusKm: number }) {
  const map = useMap()
  const { lat, lng } = center
  useEffect(() => {
    if (!map) return
    const latDelta = radiusKm / KM_PER_LAT_DEGREE
    const lngDelta = radiusKm / (KM_PER_LAT_DEGREE * Math.cos((lat * Math.PI) / 180))
    map.fitBounds(
      { north: lat + latDelta, south: lat - latDelta, east: lng + lngDelta, west: lng - lngDelta },
      0,
    )
  }, [map, lat, lng, radiusKm])
  return null
}

/** 選取的職缺改變時把地圖移到該標記 */
export function SelectedJobFollower({
  markers,
  selectedJobId,
}: {
  markers: readonly JobMarker[]
  selectedJobId: string | null
}) {
  const map = useMap()
  const target = markers.find((marker) => marker.id === selectedJobId)?.location
  const lat = target?.lat
  const lng = target?.lng
  useEffect(() => {
    if (!map || lat === undefined || lng === undefined) return
    map.panTo({ lat, lng })
    if ((map.getZoom() ?? 0) < SELECTED_JOB_MIN_ZOOM) map.setZoom(SELECTED_JOB_MIN_ZOOM)
  }, [map, lat, lng])
  return null
}
