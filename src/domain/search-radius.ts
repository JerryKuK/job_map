// 搜尋範圍：以搜尋中心為圓心的半徑，1 到 30 的整數公里

export const MIN_SEARCH_RADIUS_KM = 1
export const MAX_SEARCH_RADIUS_KM = 30
export const DEFAULT_SEARCH_RADIUS_KM = 5

export function isValidSearchRadius(km: number): boolean {
  return Number.isInteger(km) && km >= MIN_SEARCH_RADIUS_KM && km <= MAX_SEARCH_RADIUS_KM
}
