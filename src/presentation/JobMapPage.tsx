import { useId, useState } from 'react'
import { createDefaultJobSearchQuery } from '../application/job-search-query'
import type { JobSelection, MapFocus } from '../application/map-view'
import type { SearchPreferencesStore } from '../application/search-preferences'
import type { Job } from '../domain/job'
import { AddressSearchBox } from './address/AddressSearchBox'
import { useBrowserServices } from './browser-services'
import { CreateJobDialog } from './jobs/CreateJobDialog'
import { EmploymentTabPanel, EmploymentTabs } from './jobs/EmploymentTabs'
import { JobList } from './jobs/JobList'
import { SavedJobNotice } from './jobs/SavedJobNotice'
import {
  savedJobNoticeMessage,
  useSavedJobHiddenReason,
  type SaveAction,
  type SavedJob,
} from './jobs/saved-job-notice'
import { JobListPanel } from './layout/JobListPanel'
import { JobMapPanel } from './map/JobMapPanel'
import { MapLegend } from './map/MapLegend'
import { SearchThisAreaButton } from './map/SearchThisAreaButton'
import { DefaultLocationNotice } from './search/DefaultLocationNotice'
import { SearchRadiusSlider } from './search/SearchRadiusSlider'
import { searchCenterLabel } from './search/search-center-label'
import type { SearchCenter } from '../application/search-center'
import { useSearchCenter } from './search/use-search-center'
import { useSearchPreferences } from './search/use-search-preferences'
import { SimulatedFailureBanner } from './test-panel/SimulatedFailureBanner'
import { TestPanel } from './test-panel/TestPanel'

interface JobMapPageProps {
  readonly searchPreferencesStore: SearchPreferencesStore
}

/** JobMap 的畫面本體：清單面板、地圖、測試面板與新增職缺表單 */
export function JobMapPage({ searchPreferencesStore }: JobMapPageProps) {
  const browserServices = useBrowserServices()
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
  // 地圖與清單共用的選取狀態：點標記時清單捲到該筆並標示，點清單時地圖移到該標記。
  // 每次選取都換成新物件，再點同一筆時地圖也會移回去
  const [selection, setSelection] = useState<JobSelection | null>(null)
  const selectJob = (jobId: string) => setSelection({ jobId })
  // 手機版底部面板是否展開（桌面版忽略）；預設收合，讓手機版以地圖為主
  const [isListExpanded, setIsListExpanded] = useState(false)

  const [isCreatingJob, setIsCreatingJob] = useState(false)
  // 剛存檔但不在目前清單中（不在搜尋範圍內或不符合目前分頁）的職缺；有值時顯示提示與「前往查看」
  const [savedJob, setSavedJob] = useState<SavedJob | null>(null)
  // 「前往查看」要地圖移過去的位置；不改變搜尋中心與搜尋範圍。
  // 記下當時的搜尋中心：搜尋中心每次更換都是新物件，換了之後這個位置就不再標示
  const [viewedJob, setViewedJob] = useState<{
    readonly jobId: string
    readonly focus: MapFocus
    readonly searchCenter: SearchCenter | null
  } | null>(null)
  const mapFocus = viewedJob?.searchCenter === searchCenter ? viewedJob.focus : null
  const hiddenReasonOf = useSavedJobHiddenReason()
  const tabsId = useId()

  // 新增或編輯成功（清單已重新查詢）：出現在目前清單就選取它，讓清單捲到該筆、地圖移到標記，
  // 手機版面板若收合也一併展開（與點標記一致）；
  // 不在清單中則維持搜尋中心、搜尋範圍與分頁，改以提示告知原因。回傳是否出現在目前清單
  async function handleJobSaved(job: Job, action: SaveAction): Promise<boolean> {
    const reason = await hiddenReasonOf(job, query)
    if (reason === null) {
      setSavedJob(null)
      selectJob(job.id)
      setIsListExpanded(true)
      return true
    }
    setSavedJob({ job, action, reason })
    return false
  }

  function handleJobCreated(job: Job) {
    setIsCreatingJob(false)
    void handleJobSaved(job, 'created')
  }

  // 「前往查看」：不在搜尋範圍內時只把地圖移過去；不符合目前分頁時切到「全部」並選取它
  function viewSavedJob({ job, reason }: SavedJob) {
    setSavedJob(null)
    if (reason === 'outOfSearchArea') {
      setViewedJob({
        jobId: job.id,
        focus: { location: job.location, label: job.title },
        searchCenter,
      })
      return
    }
    updatePreferences({ employmentFilter: 'all' })
    selectJob(job.id)
    setIsListExpanded(true)
  }

  // 點地圖標記：手機版面板若收合就先展開，清單才能捲到並顯示該筆
  function selectJobFromMap(jobId: string) {
    selectJob(jobId)
    setIsListExpanded(true)
  }

  return (
    <>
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
                idPrefix={tabsId}
                query={query}
                onChange={(employmentFilter) => updatePreferences({ employmentFilter })}
              />
              <MapLegend />
            </>
          }
        >
          <EmploymentTabPanel idPrefix={tabsId} filter={query.employmentFilter}>
            <JobList
              query={query}
              selectedJob={selection}
              onSelectJob={selectJob}
              onJobUpdated={(job) => handleJobSaved(job, 'updated')}
              // 刪除的職缺若是選取中或「前往查看」的那筆，一併清掉，不留下指向已不存在職缺的狀態
              onJobDeleted={(jobId) => {
                setSelection((current) => (current?.jobId === jobId ? null : current))
                setViewedJob((current) => (current?.jobId === jobId ? null : current))
              }}
            />
          </EmploymentTabPanel>
        </JobListPanel>
        <section aria-label="職缺地圖區" className="relative min-h-0 flex-1">
          <JobMapPanel
            query={query}
            myLocation={myLocation}
            locating={locating}
            onReturnToMyLocation={() => void returnToMyLocation()}
            selectedJob={selection}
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
                {savedJob && (
                  <SavedJobNotice
                    message={savedJobNoticeMessage(savedJob)}
                    onView={() => viewSavedJob(savedJob)}
                    onDismiss={() => setSavedJob(null)}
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
        <CreateJobDialog onCreated={handleJobCreated} onClose={() => setIsCreatingJob(false)} />
      )}
    </>
  )
}
