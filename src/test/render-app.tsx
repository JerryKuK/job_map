// 以與正式版相同的組裝方式渲染整個 App：Axios、Zod、TanStack Query 都跑真的，只有 HTTP 由 MSW 攔截；
// 瀏覽器與 Google 這一側（地圖、定位、地址搜尋）換成假的實作
import { render } from '@testing-library/react'
import type { AddressSearchService } from '../application/address-search'
import type { GeolocationService } from '../application/geolocation'
import { DEFAULT_LOCATION } from '../domain/coordinates'
import { createHttpClient } from '../infrastructure/http-client'
import { createApiJobRepository } from '../infrastructure/job-api-repository'
import { mockApiFailureSimulation } from '../infrastructure/mock-api/config'
import { createLocalStorageSearchPreferencesStore } from '../infrastructure/search-preferences-storage'
import { App } from '../presentation/App'
import type { BrowserServices } from '../presentation/browser-services'
import { createQueryClient } from '../presentation/query-client'
import {
  fakeAddressSearch,
  TAIPEI_101_ADDRESS,
  TAIPEI_STATION_ADDRESS,
} from './fake-address-search'
import { fakeGeolocation, located } from './fake-geolocation'
import { FakeLocationPicker } from './fake-location-picker'
import { FakeMapView } from './fake-map-view'

interface RenderAppOptions {
  /** 假的定位；未指定時定位成功，我的位置就在台北車站 */
  readonly geolocation?: GeolocationService
  /** 假的地址搜尋；未指定時可以搜到台北 101 與台北車站 */
  readonly addressSearch?: AddressSearchService
  /** 請求逾時毫秒數；未指定時與正式版相同（8 秒），逾時測試傳入較小的值 */
  readonly timeoutMs?: number
}

export function renderApp({
  geolocation = fakeGeolocation(located(DEFAULT_LOCATION)),
  addressSearch = fakeAddressSearch([TAIPEI_101_ADDRESS, TAIPEI_STATION_ADDRESS]),
  timeoutMs,
}: RenderAppOptions = {}) {
  // 每個測試建立新的 QueryClient，避免快取互相影響
  const queryClient = createQueryClient()
  const jobRepository = createApiJobRepository(createHttpClient({ timeoutMs }))
  // 搜尋偏好存在 jsdom 的真 localStorage，卸載後再渲染一次即相當於重新整理；每個測試後由 setup.ts 清空
  const searchPreferencesStore = createLocalStorageSearchPreferencesStore()
  const browserServices: BrowserServices = {
    MapView: FakeMapView,
    LocationPicker: FakeLocationPicker,
    geolocation,
    addressSearch,
  }
  return render(
    <App
      queryClient={queryClient}
      jobRepository={jobRepository}
      searchPreferencesStore={searchPreferencesStore}
      browserServices={browserServices}
      failureSimulation={mockApiFailureSimulation}
    />,
  )
}
