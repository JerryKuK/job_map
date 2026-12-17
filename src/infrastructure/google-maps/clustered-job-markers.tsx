// 三色職缺標記與聚合（@googlemaps/markerclusterer，預設為帶數字的圓圈）
import { MarkerClusterer, type Marker } from '@googlemaps/markerclusterer'
import { AdvancedMarker, Pin, useMap } from '@vis.gl/react-google-maps'
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { JobMarker } from '../../application/map-view'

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
  const clusterer = useMemo(() => (map ? new MarkerClusterer({ map }) : null), [map])

  useEffect(() => {
    if (!clusterer) return
    clusterer.clearMarkers()
    clusterer.addMarkers(Object.values(elements))
  }, [clusterer, elements])

  // 卸載時把聚合從地圖移除
  useEffect(() => () => clusterer?.setMap(null), [clusterer])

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
