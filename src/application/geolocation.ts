// 取得我的位置的介面（工單 06 實作；此刻只定義形狀，與地圖、地址搜尋一併規劃）
import type { Coordinates } from '../domain/coordinates'

/** 無法取得我的位置的原因：拒絕定位、瀏覽器不支援、其他（逾時、訊號不良） */
export type GeolocationFailure = 'denied' | 'unsupported' | 'unavailable'

export type GeolocationResult =
  | { readonly ok: true; readonly location: Coordinates }
  | { readonly ok: false; readonly reason: GeolocationFailure }

export interface GeolocationService {
  getCurrentLocation(): Promise<GeolocationResult>
}
