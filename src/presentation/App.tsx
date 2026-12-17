import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import type { FailureSimulation } from '../application/failure-simulation'
import type { JobRepository } from '../application/job-repository'
import { createDefaultJobSearchQuery } from '../application/job-search-query'
import type { MapFocus } from '../application/map-view'
import type { Job } from '../domain/job'
import type { SearchPreferencesStore } from '../application/search-preferences'
import { AddressSearchBox } from './address/AddressSearchBox'
import { BrowserServicesContext, type BrowserServices } from './browser-services'
import { CreateJobDialog } from './jobs/CreateJobDialog'
import { EmploymentTabs } from './jobs/EmploymentTabs'
import { JobList } from './jobs/JobList'
import { JobRepositoryContext } from './jobs/job-repository-context'
import { OutOfSearchAreaNotice } from './jobs/OutOfSearchAreaNotice'
import {
  hiddenReasonOf,
  savedJobNoticeMessage,
  type SaveAction,
  type SavedJobNotice,
} from './jobs/saved-job-notice'
import { JobListPanel } from './layout/JobListPanel'
import { JobMapPanel } from './map/JobMapPanel'
import { MapLegend } from './map/MapLegend'
import { SearchThisAreaButton } from './map/SearchThisAreaButton'
import { SearchRadiusSlider } from './search/SearchRadiusSlider'
import { DefaultLocationNotice } from './search/DefaultLocationNotice'
import { searchCenterLabel } from './search/search-center-label'
import { useSearchCenter } from './search/use-search-center'
import { useSearchPreferences } from './search/use-search-preferences'
import { FailureSimulationContext } from './test-panel/failure-simulation-context'
import { SimulatedFailureBanner } from './test-panel/SimulatedFailureBanner'
import { TestPanel } from './test-panel/TestPanel'

interface AppProps {
  readonly queryClient: QueryClient
  readonly jobRepository: JobRepository
  readonly searchPreferencesStore: SearchPreferencesStore
  readonly browserServices: BrowserServices
  /** 模擬 API 的失敗設定（測試面板使用） */
  readonly failureSimulation: FailureSimulation
}

// JobMap 的根元件；依賴由組裝點（main.tsx）注入
export function App({
  queryClient,
  jobRepository,
  searchPreferencesStore,
  browserServices,
  failureSimulation,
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
  // 手機版底部面板是否展開（桌面版忽略）；預設收合，讓手機版以地圖為主
  const [isListExpanded, setIsListExpanded] = useState(false)

  const [isCreatingJob, setIsCreatingJob] = useState(false)
  // 剛存檔但不在目前清單中（不在搜尋範圍內或不符合目前分頁）的職缺；有值時顯示提示與「前往查看」
  const [savedJobNotice, setSavedJobNotice] = useState<SavedJobNotice | null>(null)
  // 「前往查看」要地圖移過去的位置；不改變搜尋中心與搜尋範圍
  const [mapFocus, setMapFocus] = useState<MapFocus | null>(null)

  // 新增或編輯成功（清單已重新查詢）：出現在目前清單就選取它，讓清單捲到該筆、地圖移到標記；
  // 不在清單中則維持搜尋中心、搜尋範圍與分頁，改以提示告知原因。回傳是否出現在目前清單
  function handleJobSaved(job: Job, action: SaveAction): boolean {
    const reason = hiddenReasonOf(job, query)
    if (reason === null) {
      setSavedJobNotice(null)
      setSelectedJobId(job.id)
      return true
    }
    setSavedJobNotice({ job, action, reason })
    return false
  }

  function handleJobCreated(job: Job) {
    setIsCreatingJob(false)
    handleJobSaved(job, 'created')
  }

  // 「前往查看」：不在搜尋範圍內時只把地圖移過去；不符合目前分頁時切到「全部」並選取它
  function viewSavedJob({ job, reason }: SavedJobNotice) {
    setSavedJobNotice(null)
    if (reason === 'outOfSearchArea') {
      setMapFocus({ location: job.location, label: job.title })
      return
    }
    updatePreferences({ employmentFilter: 'all' })
    setSelectedJobId(job.id)
    setIsListExpanded(true)
  }

  // 點地圖標記：手機版面板若收合就先展開，清單才能捲到並顯示該筆
  function selectJobFromMap(jobId: string) {
    setSelectedJobId(jobId)
    setIsListExpanded(true)
  }

  return (
    <QueryClientProvider client={queryClient}>
      <JobRepositoryContext.Provider value={jobRepository}>
        <BrowserServicesContext.Provider value={browserServices}>
          <FailureSimulationContext.Provider value={failureSimulation}>
            {/* 整頁固定為視窗高度不捲動：桌面左清單右地圖，手機上地圖下面板；斷點 768px（md） */}
            <main className="flex h-dvh flex-col overflow-hidden bg-slate-50 text-slate-800 md:flex-row">
              <JobListPanel
                expanded={isListExpanded}
                onExpandedChange={setIsListExpanded}
                controls={
                  <>
                    {/* 手機版標題與說明擠在同一行，讓出地圖的高度 */}
                    <div className="mb-2 flex items-start gap-2 md:mb-3">
                      <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 md:block">
                        <h1 className="text-base font-bold md:text-2xl">JobMap 地圖找工作</h1>
                        <p className="text-xs text-slate-500 md:text-sm">
                          {searchCenterLabel(searchCenter)}周邊 {query.radiusKm} 公里內的職缺
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsCreatingJob(true)}
                        className="shrink-0 rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-emerald-700"
                      >
                        新增職缺
                      </button>
                    </div>
                    {/* 預設位置提示放在面板的控制項區，手機版收合時也看得到 */}
                    {searchCenter?.source === 'defaultLocation' && (
                      <div className="mb-2 md:mb-3">
                        <DefaultLocationNotice reason={searchCenter.reason} />
                      </div>
                    )}
                    <div className="mb-2 md:mb-3">
                      <SearchRadiusSlider radiusKm={query.radiusKm} onChange={changeRadius} />
                    </div>
                    <EmploymentTabs
                      query={query}
                      onChange={(employmentFilter) => updatePreferences({ employmentFilter })}
                    />
                    <MapLegend />
                  </>
                }
              >
                <JobList
                  query={query}
                  selectedJobId={selectedJobId}
                  onSelectJob={setSelectedJobId}
                  onJobUpdated={(job) => handleJobSaved(job, 'updated')}
                />
              </JobListPanel>
              <section aria-label="地圖" className="relative min-h-0 flex-1">
                <JobMapPanel
                  query={query}
                  myLocation={myLocation}
                  locating={locating}
                  onReturnToMyLocation={() => void returnToMyLocation()}
                  selectedJobId={selectedJobId}
                  onSelectJob={selectJobFromMap}
                  onUserMoveEnd={searchCenterControl.mapMoved}
                  focus={mapFocus}
                  topOverlay={
                    // 地圖上方正中：避開手機版左上與桌面版右下的齒輪、右上的縮放控制項與底部面板
                    <div className="flex w-full max-w-sm flex-col items-center gap-2">
                      <AddressSearchBox
                        label="搜尋地址"
                        hideLabel
                        placeholder="輸入地址，換到別處找工作"
                        onSelect={searchCenterControl.selectAddress}
                      />
                      {searchCenterControl.canSearchThisArea && (
                        <SearchThisAreaButton onClick={searchCenterControl.searchThisArea} />
                      )}
                      {savedJobNotice && (
                        <OutOfSearchAreaNotice
                          message={savedJobNoticeMessage(savedJobNotice)}
                          onView={() => viewSavedJob(savedJobNotice)}
                          onDismiss={() => setSavedJobNotice(null)}
                        />
                      )}
                    </div>
                  }
                />
              </section>
            </main>
            <SimulatedFailureBanner />
            <TestPanel />
            {isCreatingJob && (
              <CreateJobDialog
                onCreated={handleJobCreated}
                onClose={() => setIsCreatingJob(false)}
              />
            )}
          </FailureSimulationContext.Provider>
        </BrowserServicesContext.Provider>
      </JobRepositoryContext.Provider>
    </QueryClientProvider>
  )
}
