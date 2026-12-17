// 測試用的假選位置地圖：以文字呈現圖釘位置，並提供模擬拖動圖釘的輸入框與按鈕
import { useState } from 'react'
import type { LocationPickerProps } from '../application/map-view'

export function FakeLocationPicker({ location, onLocationChange }: LocationPickerProps) {
  const [dragTarget, setDragTarget] = useState('')
  return (
    <div role="region" aria-label="假選位置地圖">
      <p>
        圖釘位置 {location.lat.toFixed(4)},{location.lng.toFixed(4)}
      </p>
      {/* 輸入「緯度,經度」後按下，相當於把圖釘拖到該處 */}
      <input
        aria-label="圖釘目標"
        value={dragTarget}
        onChange={(event) => setDragTarget(event.target.value)}
      />
      <button
        type="button"
        onClick={() => {
          const [lat, lng] = dragTarget.split(',').map(Number)
          onLocationChange({ lat, lng })
        }}
      >
        拖動圖釘
      </button>
    </div>
  )
}
