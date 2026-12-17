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

/** 搜尋中心改變時把地圖移過去 */
export function CenterFollower({ center }: { center: Coordinates }) {
  const map = useMap()
  const { lat, lng } = center
  useEffect(() => {
    map?.panTo({ lat, lng })
  }, [map, lat, lng])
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
