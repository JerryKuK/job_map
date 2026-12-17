// 組裝點（composition root）：唯一可以同時引用 infrastructure 與 presentation 的檔案
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { createBrowserGeolocationService } from './infrastructure/browser-geolocation'
import { createGoogleAddressSearch } from './infrastructure/google-maps/google-address-search'
import {
  createGoogleLocationPicker,
  createGoogleMapView,
} from './infrastructure/google-maps/google-maps-factory'
import { createHttpClient } from './infrastructure/http-client'
import { createApiJobRepository } from './infrastructure/job-api-repository'
import { mockApiFailureSimulation } from './infrastructure/mock-api/config'
import { createLocalStorageSearchPreferencesStore } from './infrastructure/search-preferences-storage'
import { App } from './presentation/App'
import { createQueryClient } from './presentation/query-client'

// 先等模擬 API 就緒再渲染，避免第一批請求在 Service Worker 啟動前送出；
// 以動態載入把 MSW 拆成獨立的 chunk
const { startMockApi } = await import('./infrastructure/mock-api/browser')
await startMockApi()

const rootElement = document.getElementById('root')
if (!rootElement) {
  throw new Error('找不到 #root 元素')
}

const queryClient = createQueryClient()
const jobRepository = createApiJobRepository(createHttpClient())
const searchPreferencesStore = createLocalStorageSearchPreferencesStore()
// 金鑰與 Map ID 來自不進版控的 .env.local；未設定 Map ID 時使用示範 Map ID
const googleMapsConfig = {
  apiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY,
  mapId: import.meta.env.VITE_GOOGLE_MAPS_MAP_ID,
}
const browserServices = {
  MapView: createGoogleMapView(googleMapsConfig),
  LocationPicker: createGoogleLocationPicker(googleMapsConfig),
  geolocation: createBrowserGeolocationService(),
  // 需要在 Google Cloud 啟用 Places API (New)；未啟用時地址搜尋框會顯示錯誤，其餘功能照常
  addressSearch: createGoogleAddressSearch({
    apiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY,
  }),
}

createRoot(rootElement).render(
  <StrictMode>
    <App
      queryClient={queryClient}
      jobRepository={jobRepository}
      searchPreferencesStore={searchPreferencesStore}
      browserServices={browserServices}
      failureSimulation={mockApiFailureSimulation}
    />
  </StrictMode>,
)
