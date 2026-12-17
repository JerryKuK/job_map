// GET /api/jobs 的查詢參數合約：前端送出與模擬 API 解讀用同一份定義，兩邊不會各寫各的
import type { JobSearchQuery } from '../application/job-search-query'
import { isValidCoordinates } from '../domain/coordinates'
import { isEmploymentFilter } from '../domain/job-search'
import { isValidSearchRadius } from '../domain/search-radius'

/** 把查詢條件轉成查詢參數：lat、lng、radiusKm、employmentFilter */
export function toJobSearchParams(query: JobSearchQuery) {
  return {
    lat: query.center.lat,
    lng: query.center.lng,
    radiusKm: query.radiusKm,
    employmentFilter: query.employmentFilter,
  }
}

/** 把查詢字串轉成數字；缺少或空字串視為無效 */
function numberParam(params: URLSearchParams, name: string): number {
  const raw = params.get(name)
  return raw === null || raw.trim() === '' ? Number.NaN : Number(raw)
}

/** 解讀查詢參數；缺少、不是數字、座標或搜尋範圍超出範圍、分頁不存在時回傳 null */
export function parseJobSearchParams(params: URLSearchParams): JobSearchQuery | null {
  const lat = numberParam(params, 'lat')
  const lng = numberParam(params, 'lng')
  const radiusKm = numberParam(params, 'radiusKm')
  const employmentFilter = params.get('employmentFilter')
  const isValid =
    isValidCoordinates({ lat, lng }) &&
    isValidSearchRadius(radiusKm) &&
    isEmploymentFilter(employmentFilter)
  return isValid ? { center: { lat, lng }, radiusKm, employmentFilter } : null
}
