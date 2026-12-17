// 測試用的假定位：依序回傳指定的結果，取代瀏覽器的 navigator.geolocation
import type {
  GeolocationFailure,
  GeolocationResult,
  GeolocationService,
} from '../application/geolocation'
import type { Coordinates } from '../domain/coordinates'

export const located = (location: Coordinates): GeolocationResult => ({ ok: true, location })
export const failed = (reason: GeolocationFailure): GeolocationResult => ({ ok: false, reason })

/** 第 n 次請求定位回傳第 n 個結果；請求次數超過時重複最後一個 */
export function fakeGeolocation(...results: GeolocationResult[]): GeolocationService {
  let calls = 0
  return {
    getCurrentLocation: async () => {
      const result = results[Math.min(calls, results.length - 1)]
      calls += 1
      return result
    },
  }
}
