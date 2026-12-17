// GeolocationService 的瀏覽器實作（navigator.geolocation）
import type { GeolocationResult, GeolocationService } from '../application/geolocation'

/** 定位逾時：瀏覽器預設會無限等待，使用者不回應權限提示時畫面會一直停在定位中 */
const DEFAULT_TIMEOUT_MS = 10_000
/** 一分鐘內取得過的位置可以直接沿用，連按「回到我的位置」不必每次重新定位 */
const MAXIMUM_AGE_MS = 60_000

/** GeolocationPositionError.code：1 拒絕定位、2 無法取得、3 逾時 */
const PERMISSION_DENIED = 1

export function createBrowserGeolocationService({
  timeoutMs = DEFAULT_TIMEOUT_MS,
}: { timeoutMs?: number } = {}): GeolocationService {
  return {
    getCurrentLocation: () =>
      new Promise<GeolocationResult>((resolve) => {
        if (!navigator.geolocation) {
          resolve({ ok: false, reason: 'unsupported' })
          return
        }
        navigator.geolocation.getCurrentPosition(
          ({ coords }) =>
            resolve({ ok: true, location: { lat: coords.latitude, lng: coords.longitude } }),
          // 逾時與訊號不良對使用者而言都是「暫時無法取得」
          ({ code }) =>
            resolve({ ok: false, reason: code === PERMISSION_DENIED ? 'denied' : 'unavailable' }),
          { enableHighAccuracy: false, timeout: timeoutMs, maximumAge: MAXIMUM_AGE_MS },
        )
      }),
  }
}
