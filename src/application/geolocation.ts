// 取得我的位置的介面：正式版以瀏覽器的 navigator.geolocation 實作，測試換成假的實作
import type { Coordinates } from '../domain/coordinates'

/** 無法取得我的位置的原因：拒絕定位、瀏覽器不支援、其他（逾時、訊號不良） */
export type GeolocationFailure = 'denied' | 'unsupported' | 'unavailable'

export type GeolocationResult =
  | { readonly ok: true; readonly location: Coordinates }
  | { readonly ok: false; readonly reason: GeolocationFailure }

export interface GeolocationService {
  getCurrentLocation(): Promise<GeolocationResult>
}
