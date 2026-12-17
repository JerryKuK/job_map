import { useState } from 'react'
import type { CameraMove, ViewedLocation } from '../../application/map-view'
import type { JobSelection } from '../jobs/job-selection'
import type { SearchCenter } from '../../application/search-center'

interface MapCameraInputs {
  readonly searchCenter: SearchCenter
  readonly radiusKm: number
  readonly selection: JobSelection | null
  readonly viewedLocation: ViewedLocation | null
}

/**
 * 決定地圖什麼時候移、移去哪，交給地圖的 camera。依下列動作各下一次指令：
 * - 換了搜尋中心（即使座標相同，例如拖走地圖後按「回到我的位置」）或搜尋範圍 → 移回搜尋範圍
 * - 選取職缺（即使是同一筆，例如拖走地圖後再點一次清單） → 移到該標記
 * - 「前往查看」 → 移到查看的位置
 * 以物件是否換新判斷「有沒有新動作」：搜尋中心、選取、查看位置每次都由使用者的動作建立新物件。
 * 同時發生時，查看優先於選取，選取優先於搜尋範圍。
 */
export function useMapCamera(inputs: MapCameraInputs): CameraMove {
  const [last, setLast] = useState<{ inputs: MapCameraInputs; move: CameraMove }>(() => ({
    inputs,
    move: { seq: 0, to: 'searchArea' },
  }))
  const changed = (key: keyof MapCameraInputs) => inputs[key] !== last.inputs[key]
  // 逐一比對 MapCameraInputs 的每個欄位；加欄位時不必另外維護清單
  if (!(Object.keys(inputs) as (keyof MapCameraInputs)[]).some(changed)) return last.move

  const seq = last.move.seq + 1
  let move = last.move
  if (inputs.viewedLocation && changed('viewedLocation')) move = { seq, to: 'viewedLocation' }
  else if (inputs.selection && changed('selection')) {
    move = { seq, to: 'job', jobId: inputs.selection.jobId }
  } else if (changed('searchCenter') || changed('radiusKm')) move = { seq, to: 'searchArea' }
  // 依上一次輸入算出的狀態在 render 中更新（React 允許的「依 props 調整 state」寫法）
  setLast({ inputs, move })
  return move
}
