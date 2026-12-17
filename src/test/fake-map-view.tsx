// 測試用的假地圖：把收到的輸入以可查詢的文字與按鈕呈現，取代真的 Google 地圖
import { useState } from 'react'
import type { CameraMove, MapViewProps } from '../application/map-view'
import { EMPLOYMENT_COMBINATION_LABELS } from '../presentation/employment-type-display'

const latLng = ({ lat, lng }: { lat: number; lng: number }) => `${lat.toFixed(4)},${lng.toFixed(4)}`

export function FakeMapView({
  center,
  myLocation,
  radiusKm,
  markers,
  selectedJobId,
  onSelectJob,
  onUserMoveEnd,
  viewedLocation,
  camera,
}: MapViewProps) {
  const [dragTarget, setDragTarget] = useState('')
  // 與真的地圖一樣，每個移動指令只執行一次；這裡記下各種移動的次數
  const [moves, setMoves] = useState({ last: null as CameraMove | null, searchArea: 0, job: 0 })
  if (camera !== moves.last) {
    setMoves({
      last: camera,
      searchArea: moves.searchArea + (camera.to === 'searchArea' ? 1 : 0),
      job: moves.job + (camera.to === 'job' ? 1 : 0),
    })
  }
  const selected = markers.find((marker) => marker.id === selectedJobId)
  return (
    <div role="region" aria-label="假地圖">
      <p>地圖中心 {latLng(center)}</p>
      <p>
        搜尋範圍圓 圓心 {latLng(center)} 半徑 {radiusKm} 公里
      </p>
      {myLocation && <p>我的位置標示 {latLng(myLocation)}</p>}
      <p>地圖移到 {selected ? selected.title : '（無）'}</p>
      <p>移到搜尋範圍 {moves.searchArea} 次</p>
      <p>移到選取的職缺 {moves.job} 次</p>
      {viewedLocation && (
        <p>
          地圖查看 {viewedLocation.label} {latLng(viewedLocation.location)}
        </p>
      )}
      <ul aria-label="地圖標記">
        {markers.map((marker) => (
          <li key={marker.id}>
            <button type="button" data-color={marker.color} onClick={() => onSelectJob(marker.id)}>
              標記 {marker.title}（{EMPLOYMENT_COMBINATION_LABELS[marker.kind]}）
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
