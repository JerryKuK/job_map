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

/** 定位要等測試呼叫 resolve 才回來，用來模擬定位很慢、結果晚到 */
export function slowGeolocation() {
  const waiting: ((result: GeolocationResult) => void)[] = []
  return {
    service: {
      getCurrentLocation: () =>
        new Promise<GeolocationResult>((resolve) => {
          waiting.push(resolve)
        }),
    } satisfies GeolocationService,
    /** 讓目前還在等的定位全部以 result 回來 */
    resolve(result: GeolocationResult) {
      for (const resolve of waiting.splice(0)) resolve(result)
    },
  }
}
