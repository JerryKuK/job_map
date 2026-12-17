// 以與正式版相同的組裝方式渲染整個 App：Axios、Zod、TanStack Query 都跑真的，只有 HTTP 由 MSW 攔截；
// 瀏覽器與 Google 這一側（地圖、定位）換成假的實作
import { render } from '@testing-library/react'
import type { GeolocationService } from '../application/geolocation'
import { DEFAULT_LOCATION } from '../domain/coordinates'
import { createHttpClient } from '../infrastructure/http-client'
import { createApiJobRepository } from '../infrastructure/job-api-repository'
import { createLocalStorageSearchPreferencesStore } from '../infrastructure/search-preferences-storage'
import { App } from '../presentation/App'
import type { BrowserServices } from '../presentation/browser-services'
import { createQueryClient } from '../presentation/query-client'
import { fakeGeolocation, located } from './fake-geolocation'
import { FakeMapView } from './fake-map-view'

interface RenderAppOptions {
  /** 假的定位；未指定時定位成功，我的位置就在台北車站 */
  readonly geolocation?: GeolocationService
}

export function renderApp({
  geolocation = fakeGeolocation(located(DEFAULT_LOCATION)),
}: RenderAppOptions = {}) {
  // 每個測試建立新的 QueryClient，避免快取互相影響
  const queryClient = createQueryClient()
  const jobRepository = createApiJobRepository(createHttpClient())
  // 搜尋偏好存在 jsdom 的真 localStorage，卸載後再渲染一次即相當於重新整理；每個測試後由 setup.ts 清空
  const searchPreferencesStore = createLocalStorageSearchPreferencesStore()
  const browserServices: BrowserServices = { MapView: FakeMapView, geolocation }
  return render(
    <App
      queryClient={queryClient}
      jobRepository={jobRepository}
      searchPreferencesStore={searchPreferencesStore}
      browserServices={browserServices}
    />,
  )
}
