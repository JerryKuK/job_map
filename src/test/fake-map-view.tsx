// 測試用的假地圖：把收到的輸入以可查詢的文字與按鈕呈現，取代真的 Google 地圖
import { useState } from 'react'
import type { JobSelection, MapViewProps, MarkerKind } from '../application/map-view'

const KIND_TEXT: Record<MarkerKind, string> = {
  fullTime: '正職',
  partTime: '打工',
  both: '兩者皆是',
}

export function FakeMapView({
  center,
  myLocation,
  radiusKm,
  markers,
  selectedJob,
  onSelectJob,
  onUserMoveEnd,
  focus,
}: MapViewProps) {
  const [dragTarget, setDragTarget] = useState('')
  // 真的地圖每收到一個新的選取物件就移過去一次；這裡記下次數
  const [moves, setMoves] = useState<{ last: JobSelection | null; count: number }>({
    last: null,
    count: 0,
  })
  if (selectedJob !== moves.last) {
    setMoves({ last: selectedJob, count: moves.count + (selectedJob ? 1 : 0) })
  }
  const selected = markers.find((marker) => marker.id === selectedJob?.jobId)
  return (
    <div role="region" aria-label="假地圖">
      <p>
        地圖中心 {center.lat.toFixed(4)},{center.lng.toFixed(4)}
      </p>
      <p>
        搜尋範圍圓 圓心 {center.lat.toFixed(4)},{center.lng.toFixed(4)} 半徑 {radiusKm} 公里
      </p>
      {myLocation && (
        <p>
          我的位置標示 {myLocation.lat.toFixed(4)},{myLocation.lng.toFixed(4)}
        </p>
      )}
      <p>地圖移到 {selected ? selected.title : '（無）'}</p>
      <p>移到選取的職缺 {moves.count} 次</p>
      {focus && (
        <p>
          地圖查看 {focus.label} {focus.location.lat.toFixed(4)},{focus.location.lng.toFixed(4)}
        </p>
      )}
      <ul aria-label="地圖標記">
        {markers.map((marker) => (
          <li key={marker.id}>
            <button type="button" data-color={marker.color} onClick={() => onSelectJob(marker.id)}>
              標記 {marker.title}（{KIND_TEXT[marker.kind]}）
            </button>
          </li>
        ))}
      </ul>
      {/* 模擬使用者拖曳地圖：輸入「緯度,經度」後按下，回報拖曳結束時的地圖中心 */}
      <input
        aria-label="拖曳目標"
        value={dragTarget}
        onChange={(event) => setDragTarget(event.target.value)}
      />
      <button
        type="button"
        onClick={() => {
          const [lat, lng] = dragTarget.split(',').map(Number)
          onUserMoveEnd({ lat, lng })
        }}
      >
        拖曳地圖
      </button>
    </div>
  )
}
