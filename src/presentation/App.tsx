import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import type { JobRepository } from '../application/job-repository'
import { createDefaultJobSearchQuery } from '../application/job-search-query'
import type { SearchPreferencesStore } from '../application/search-preferences'
import { BrowserServicesContext, type BrowserServices } from './browser-services'
import { EmploymentTabs } from './jobs/EmploymentTabs'
import { JobList } from './jobs/JobList'
import { JobRepositoryContext } from './jobs/job-repository-context'
import { JobMapPanel } from './map/JobMapPanel'
import { SearchRadiusSlider } from './search/SearchRadiusSlider'
import { DefaultLocationNotice } from './search/DefaultLocationNotice'
import { searchCenterLabel } from './search/search-center-label'
import { useSearchCenter } from './search/use-search-center'
import { useSearchPreferences } from './search/use-search-preferences'
import { TestPanel } from './test-panel/TestPanel'

interface AppProps {
  readonly queryClient: QueryClient
  readonly jobRepository: JobRepository
  readonly searchPreferencesStore: SearchPreferencesStore
  readonly browserServices: BrowserServices
}

// JobMap 的根元件；依賴由組裝點（main.tsx）注入
export function App({
  queryClient,
  jobRepository,
  searchPreferencesStore,
  browserServices,
}: AppProps) {
  // 搜尋範圍與分頁來自保存的搜尋偏好；搜尋中心來自定位，第一次定位有結果前暫用預設位置
  const [baseQuery] = useState(createDefaultJobSearchQuery)
  const [preferences, updatePreferences] = useSearchPreferences(searchPreferencesStore)
  const searchCenterControl = useSearchCenter(browserServices.geolocation)
  const { searchCenter, myLocation, locating, returnToMyLocation } = searchCenterControl
  const query = {
    ...baseQuery,
    ...preferences,
    center: searchCenter?.coordinates ?? baseQuery.center,
  }
  const changeRadius = (radiusKm: number) => updatePreferences({ radiusKm })
  // 地圖與清單共用的選取狀態：點標記時清單捲到該筆並標示，點清單時地圖移到該標記
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null)

  return (
    <QueryClientProvider client={queryClient}>
      <JobRepositoryContext.Provider value={jobRepository}>
        <BrowserServicesContext.Provider value={browserServices}>
          <main className="min-h-screen bg-slate-50 text-slate-800">
            <div className="mx-auto max-w-xl px-4 py-6">
              <h1 className="text-2xl font-bold">JobMap 地圖找工作</h1>
              <p className="mt-1 mb-4 text-sm text-slate-500">
                {searchCenterLabel(searchCenter)}周邊 {query.radiusKm} 公里內的職缺
              </p>
              {searchCenter?.source === 'defaultLocation' && (
                <div className="mb-4">
                  <DefaultLocationNotice reason={searchCenter.reason} />
                </div>
              )}
              <div className="mb-4">
                <SearchRadiusSlider radiusKm={query.radiusKm} onChange={changeRadius} />
              </div>
              <EmploymentTabs
                query={query}
                onChange={(employmentFilter) => updatePreferences({ employmentFilter })}
              />
              {/* 地圖區塊暫放在清單上方；桌面並排與手機底部面板由工單 08 處理 */}
              <section aria-label="地圖" className="mb-4">
                <JobMapPanel
                  query={query}
                  myLocation={myLocation}
                  locating={locating}
                  onReturnToMyLocation={() => void returnToMyLocation()}
                  selectedJobId={selectedJobId}
                  onSelectJob={setSelectedJobId}
                  onUserMoveEnd={searchCenterControl.mapMoved}
                  canSearchThisArea={searchCenterControl.canSearchThisArea}
                  onSearchThisArea={searchCenterControl.searchThisArea}
                />
              </section>
              <JobList query={query} selectedJobId={selectedJobId} onSelectJob={setSelectedJobId} />
            </div>
          </main>
          <TestPanel />
        </BrowserServicesContext.Provider>
      </JobRepositoryContext.Provider>
    </QueryClientProvider>
  )
}
