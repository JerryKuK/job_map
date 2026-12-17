import type { JobSearchQuery } from '../../application/job-search-query'
import type { GeolocationService } from '../../application/geolocation'
import type { SearchPreferencesStore } from '../../application/search-preferences'
import type { EmploymentFilter } from '../../domain/job-search'
import { useSearchCenter } from './use-search-center'
import { useSearchPreferences } from './use-search-preferences'

/**
 * 查詢職缺的條件：搜尋中心來自定位、地圖中心或地址；搜尋範圍與分頁來自保存的搜尋偏好。
 * 呼叫端只拿到組好的查詢條件與改條件的動作，不必自己拼。
 */
export function useJobSearchQuery(
  preferencesStore: SearchPreferencesStore,
  geolocation: GeolocationService,
) {
  const [preferences, updatePreferences] = useSearchPreferences(preferencesStore)
  const searchCenterControl = useSearchCenter(geolocation)
  const query: JobSearchQuery = {
    ...preferences,
    center: searchCenterControl.searchCenter.coordinates,
  }

  return {
    query,
    /** 搜尋中心與更換它的動作（定位、拖動地圖、選地址） */
    searchCenterControl,
    changeRadius: (radiusKm: number) => updatePreferences({ radiusKm }),
    changeEmploymentFilter: (employmentFilter: EmploymentFilter) =>
      updatePreferences({ employmentFilter }),
  }
}
