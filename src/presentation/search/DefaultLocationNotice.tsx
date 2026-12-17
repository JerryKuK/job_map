import type { GeolocationFailure } from '../../application/geolocation'
import { DEFAULT_LOCATION_NAME } from '../../domain/coordinates'

const REASON_TEXT: Record<GeolocationFailure, string> = {
  denied: '你沒有允許定位',
  unsupported: '這個瀏覽器不支援定位',
  unavailable: '暫時無法取得你的位置',
}

/** 以預設位置作為搜尋中心時的提示：說明原因，並提醒目前不是實際位置 */
export function DefaultLocationNotice({ reason }: { reason: GeolocationFailure }) {
  return (
    <p
      role="status"
      aria-label="預設位置提示"
      className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900"
    >
      {REASON_TEXT[reason]}，目前以{DEFAULT_LOCATION_NAME}作為搜尋中心，不是你的實際位置。
    </p>
  )
}
