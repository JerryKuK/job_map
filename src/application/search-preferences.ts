// 搜尋偏好：保存在瀏覽器中、重新整理後沿用的查詢設定（搜尋範圍與目前分頁）。
// 搜尋中心依規格不保存，所以不在這裡。
import { EMPLOYMENT_FILTERS, type EmploymentFilter } from '../domain/job-search'
import { DEFAULT_SEARCH_RADIUS_KM, isValidSearchRadius } from '../domain/search-radius'

export interface SearchPreferences {
  readonly radiusKm: number
  readonly employmentFilter: EmploymentFilter
}

export const DEFAULT_SEARCH_PREFERENCES: SearchPreferences = {
  radiusKm: DEFAULT_SEARCH_RADIUS_KM,
  employmentFilter: 'all',
}

/** 讀取與寫入搜尋偏好的地方；實作由組裝點注入（正式版存 localStorage） */
export interface SearchPreferencesStore {
  load(): SearchPreferences
  save(preferences: SearchPreferences): void
}

function isEmploymentFilter(value: unknown): value is EmploymentFilter {
  return (EMPLOYMENT_FILTERS as readonly unknown[]).includes(value)
}

/**
 * 把讀回的保存值轉成搜尋偏好。保存值可能被手動改壞或來自舊版本，
 * 所以每個欄位各自檢查，不合法的欄位回到預設值，合法的欄位保留。
 */
export function parseSearchPreferences(raw: unknown): SearchPreferences {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return DEFAULT_SEARCH_PREFERENCES
  }
  const { radiusKm, employmentFilter } = raw as Record<string, unknown>
  return {
    radiusKm:
      typeof radiusKm === 'number' && isValidSearchRadius(radiusKm)
        ? radiusKm
        : DEFAULT_SEARCH_PREFERENCES.radiusKm,
    employmentFilter: isEmploymentFilter(employmentFilter)
      ? employmentFilter
      : DEFAULT_SEARCH_PREFERENCES.employmentFilter,
  }
}
