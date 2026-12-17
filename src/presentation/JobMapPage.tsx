import { useId } from 'react'
import type { SearchPreferencesStore } from '../application/search-preferences'
import { AddressSearchBox } from './address/AddressSearchBox'
import { useBrowserServices } from './browser-services'
import { CreateJobDialog } from './jobs/CreateJobDialog'
import { EmploymentTabPanel, EmploymentTabs } from './jobs/EmploymentTabs'
import { JobDetailDialog } from './jobs/JobDetailDialog'
import { JobList } from './jobs/JobList'
import { SavedJobNotice } from './jobs/SavedJobNotice'
import { useJobBrowsing } from './jobs/use-job-browsing'
import { JobListPanel } from './layout/JobListPanel'
import { JobMapPanel } from './map/JobMapPanel'
import { MapLegend } from './map/MapLegend'
import { SearchThisAreaButton } from './map/SearchThisAreaButton'
import { DefaultLocationNotice } from './search/DefaultLocationNotice'
import { SearchRadiusSlider } from './search/SearchRadiusSlider'
import { searchCenterLabel } from './search/search-center-label'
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
  // 搜尋範圍與分頁來自保存的搜尋偏好；搜尋中心來自定位、地圖中心或地址
  const [preferences, updatePreferences] = useSearchPreferences(searchPreferencesStore)
  const searchCenterControl = useSearchCenter(browserServices.geolocation)
  const { searchCenter, myLocation, locating, returnToMyLocation } = searchCenterControl
  const query = { ...preferences, center: searchCenter.coordinates }
  const changeRadius = (radiusKm: number) => updatePreferences({ radiusKm })
  const browsing = useJobBrowsing({
    query,
    searchCenter,
    showAllJobs: () => updatePreferences({ employmentFilter: 'all' }),
  })
  const tabsId = useId()

  return (
    <>
      {/* 整頁固定為視窗高度不捲動：桌面左清單右地圖，手機上地圖下面板；斷點 768px（md） */}
      <main className="flex h-dvh flex-col overflow-hidden bg-slate-50 text-slate-800 md:flex-row">
        <JobListPanel
          expanded={browsing.isListExpanded}
          onExpandedChange={browsing.setListExpanded}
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
                  onClick={browsing.startCreating}
                  className="shrink-0 rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-emerald-700"
                >
                  新增職缺
                </button>
              </div>
              {/* 預設位置提示放在面板的控制項區，手機版收合時也看得到 */}
              {searchCenter.source === 'defaultLocation' && (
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
            <JobList query={query} selectedJob={browsing.selection} onOpenJob={browsing.openJob} />
          </EmploymentTabPanel>
        </JobListPanel>
        <section aria-label="職缺地圖區" className="relative min-h-0 flex-1">
          <JobMapPanel
            query={query}
            searchCenter={searchCenter}
            myLocation={myLocation}
            locating={locating}
            onReturnToMyLocation={() => void returnToMyLocation()}
            selectedJob={browsing.selection}
            onSelectJob={browsing.selectFromMap}
            onUserMoveEnd={searchCenterControl.mapMoved}
            focus={browsing.mapFocus}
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
                {browsing.savedJobNotice && <SavedJobNotice notice={browsing.savedJobNotice} />}
              </div>
            }
          />
        </section>
      </main>
      <SimulatedFailureBanner />
      <TestPanel onJobsReset={browsing.jobsReset} />
      {browsing.detailJob && (
        <JobDetailDialog
          job={browsing.detailJob}
          onClose={browsing.closeDetail}
          onUpdated={browsing.jobUpdated}
          onDeleted={browsing.jobDeleted}
        />
      )}
      {browsing.isCreatingJob && (
        <CreateJobDialog onCreated={browsing.jobCreated} onClose={browsing.cancelCreating} />
      )}
    </>
  )
}
