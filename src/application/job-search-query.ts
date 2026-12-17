// 查詢職缺的條件與預設值
import { DEFAULT_LOCATION } from '../domain/coordinates'
import type { JobSearchCriteria } from '../domain/job-search'
import { DEFAULT_SEARCH_RADIUS_KM } from '../domain/search-radius'

/** 查詢職缺時送給 API 的條件：搜尋中心、搜尋範圍與僱用類型篩選 */
export type JobSearchQuery = JobSearchCriteria

/** 尚未接上我的位置、搜尋範圍滑桿與分頁前使用的預設條件 */
export function createDefaultJobSearchQuery(): JobSearchQuery {
  return { center: DEFAULT_LOCATION, radiusKm: DEFAULT_SEARCH_RADIUS_KM, employmentFilter: 'all' }
}
