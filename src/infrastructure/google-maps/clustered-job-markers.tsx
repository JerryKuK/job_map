// 三色職缺標記與聚合（@googlemaps/markerclusterer，聚合以帶數字的深灰圓圈呈現）
import {
  MarkerClusterer,
  type Marker,
  type onClusterClickHandler,
  type Renderer,
} from '@googlemaps/markerclusterer'
import { AdvancedMarker, Pin, useMap } from '@vis.gl/react-google-maps'
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { JobMarker } from '../../application/map-view'

/**
 * 聚合圓圈：深灰底、白色數字。預設的藍／紅配色容易和正職藍、打工橘的標記混淆，所以改成中性色。
 * 數字越大圓圈越大。點聚合時拉近到剛好容納其中的標記。
 */
const clusterRenderer: Renderer = {
  render: ({ count, position, bounds }, _stats, map) => {
    const size = Math.min(56, 32 + Math.log10(count) * 14)
    const element = document.createElement('div')
    element.textContent = String(count)
    element.setAttribute('aria-label', `${count} 筆職缺`)
    Object.assign(element.style, {
      width: `${size}px`,
      height: `${size}px`,
      borderRadius: '9999px',
      background: 'rgba(30, 41, 59, 0.85)',
      boxShadow: '0 0 0 4px rgba(30, 41, 59, 0.25)',
      color: '#fff',
      font: '600 13px system-ui, sans-serif',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      // 以圓心對準座標（AdvancedMarker 預設以底部中央對準）
      transform: 'translateY(50%)',
    })
    const marker = new google.maps.marker.AdvancedMarkerElement({
      position,
      content: element,
      zIndex: 1000 + count,
    })
    // 以 DOM 事件 gmp-click 監聽（Google 建議的寫法）；聚合套件內建的點擊處理改用已棄用的
    // addListener('gmp-click')，會在主控台出現棄用警告，所以關掉內建處理、改在這裡做相同的事
    marker.addEventListener('gmp-click', () => {
      if (bounds) map.fitBounds(bounds)
    })
    return marker
  },
}

/** 關掉聚合套件內建的點擊處理（它在 onClusterClick 為假值時不掛監聽），由 clusterRenderer 處理 */
const NO_BUILT_IN_CLUSTER_CLICK = null as unknown as onClusterClickHandler

interface ClusteredJobMarkersProps {
  readonly markers: readonly JobMarker[]
  readonly selectedJobId: string | null
  readonly onSelectJob: (jobId: string) => void
}

export function ClusteredJobMarkers({
  markers,
  selectedJobId,
  onSelectJob,
}: ClusteredJobMarkersProps) {
  const map = useMap()
  const [elements, setElements] = useState<Record<string, Marker>>({})
  // 建立時先不給 map，改在 effect 中掛上、清除時拿下；若在建立時就給 map 而只在清除時移除，
  // StrictMode 的模擬卸載會把它 setMap(null) 後不再加回，聚合就永遠不會出現
  const clusterer = useMemo(
    () =>
      map
        ? new MarkerClusterer({
            renderer: clusterRenderer,
            onClusterClick: NO_BUILT_IN_CLUSTER_CLICK,
          })
        : null,
    [map],
  )

  useEffect(() => {
    if (!clusterer || !map) return
    clusterer.setMap(map)
    return () => clusterer.setMap(null)
  }, [clusterer, map])

  useEffect(() => {
    if (!clusterer) return
    clusterer.clearMarkers(true)
    clusterer.addMarkers(Object.values(elements))
  }, [clusterer, elements])

  // 收集每個標記的 DOM 實體交給聚合；必須是穩定的參考，否則每次 render 都會 setState 循環
  const setMarkerRef = useCallback((marker: Marker | null, id: string) => {
    setElements((prev) => {
      if ((marker && prev[id] === marker) || (!marker && !prev[id])) return prev
      if (marker) return { ...prev, [id]: marker }
      const next = { ...prev }
      delete next[id]
      return next
    })
  }, [])

  return markers.map((marker) => (
    <JobMarkerPin
      key={marker.id}
      marker={marker}
      selected={marker.id === selectedJobId}
      onSelect={onSelectJob}
      setMarkerRef={setMarkerRef}
    />
  ))
}

function JobMarkerPin({
  marker,
  selected,
  onSelect,
  setMarkerRef,
}: {
  marker: JobMarker
  selected: boolean
  onSelect: (jobId: string) => void
  setMarkerRef: (marker: Marker | null, id: string) => void
}) {
  const { id } = marker
  const ref = useCallback(
    (element: google.maps.marker.AdvancedMarkerElement | null) => setMarkerRef(element, id),
    [setMarkerRef, id],
  )
  return (
    <AdvancedMarker
      ref={ref}
      position={marker.location}
      title={marker.title}
      zIndex={selected ? 1000 : undefined}
      onClick={() => onSelect(id)}
    >
      <Pin
        background={marker.color}
        borderColor={selected ? '#0f172a' : '#ffffff'}
        glyphColor="#ffffff"
        scale={selected ? 1.4 : 1}
      />
    </AdvancedMarker>
  )
}
