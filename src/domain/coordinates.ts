// 座標與距離計算

/** 地理座標（WGS84 十進位度數） */
export interface Coordinates {
  readonly lat: number
  readonly lng: number
}

/** 緯度的絕對值上限（度） */
const MAX_ABSOLUTE_LATITUDE = 90
/** 經度的絕對值上限（度） */
const MAX_ABSOLUTE_LONGITUDE = 180

/** 座標是否在有效範圍內：緯度 ±90、經度 ±180（含邊界）；不是有限數字時無效 */
export function isValidCoordinates({ lat, lng }: Coordinates): boolean {
  // NaN 與任何數比較都是 false，所以不必另外檢查
  return Math.abs(lat) <= MAX_ABSOLUTE_LATITUDE && Math.abs(lng) <= MAX_ABSOLUTE_LONGITUDE
}

/** 預設位置的名稱：無法取得我的位置時以台北車站代替 */
export const DEFAULT_LOCATION_NAME = '台北車站'

/** 預設位置（台北車站）的座標 */
export const DEFAULT_LOCATION: Coordinates = { lat: 25.0478, lng: 121.517 }

/** Haversine 公式使用的地球平均半徑（公里） */
const EARTH_RADIUS_KM = 6371

const toRadians = (degrees: number) => (degrees * Math.PI) / 180

/** 以 Haversine 公式計算兩點的大圓距離（公里） */
export function distanceKm(from: Coordinates, to: Coordinates): number {
  const dLat = toRadians(to.lat - from.lat)
  const dLng = toRadians(to.lng - from.lng)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(from.lat)) * Math.cos(toRadians(to.lat)) * Math.sin(dLng / 2) ** 2
  // 浮點誤差可能讓 a 略大於 1，先夾住避免 asin 回傳 NaN
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(Math.min(1, a)))
}
