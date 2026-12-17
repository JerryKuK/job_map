// 瀏覽器定位實作的錯誤代碼對應；以假的 navigator.geolocation 取代瀏覽器
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createBrowserGeolocationService } from './browser-geolocation'

type Callbacks = Parameters<Geolocation['getCurrentPosition']>

function stubGeolocation(respond: (success: Callbacks[0], error: Callbacks[1]) => void) {
  vi.stubGlobal('navigator', {
    geolocation: {
      getCurrentPosition: (success: Callbacks[0], error: Callbacks[1]) => respond(success, error),
    },
  })
}

function positionError(code: number) {
  return { code, message: '', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 }
}

describe('瀏覽器定位', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('定位成功時回傳我的位置', async () => {
    stubGeolocation((success) =>
      success({ coords: { latitude: 25.033, longitude: 121.5654 } } as GeolocationPosition),
    )

    await expect(createBrowserGeolocationService().getCurrentLocation()).resolves.toEqual({
      ok: true,
      location: { lat: 25.033, lng: 121.5654 },
    })
  })

  it.each([
    { code: 1, reason: 'denied' },
    { code: 2, reason: 'unavailable' },
    { code: 3, reason: 'unavailable' },
  ])('錯誤代碼 $code 對應到 $reason', async ({ code, reason }) => {
    stubGeolocation((_success, error) => error?.(positionError(code) as GeolocationPositionError))

    await expect(createBrowserGeolocationService().getCurrentLocation()).resolves.toEqual({
      ok: false,
      reason,
    })
  })

  it('瀏覽器沒有 navigator.geolocation 時回報不支援', async () => {
    vi.stubGlobal('navigator', {})

    await expect(createBrowserGeolocationService().getCurrentLocation()).resolves.toEqual({
      ok: false,
      reason: 'unsupported',
    })
  })
})
