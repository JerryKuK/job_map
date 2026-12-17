import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import type { FailureSimulation } from '../application/failure-simulation'
import type { JobRepository } from '../application/job-repository'
import type { SearchPreferencesStore } from '../application/search-preferences'
import { BrowserServicesContext, type BrowserServices } from './browser-services'
import { JobMapPage } from './JobMapPage'
import { JobRepositoryContext } from './jobs/job-repository-context'
import { FailureSimulationContext } from './test-panel/failure-simulation-context'

interface AppProps {
  readonly queryClient: QueryClient
  readonly jobRepository: JobRepository
  readonly searchPreferencesStore: SearchPreferencesStore
  readonly browserServices: BrowserServices
  /** 模擬 API 的失敗設定（測試面板使用） */
  readonly failureSimulation: FailureSimulation
}

// JobMap 的根元件：把組裝點（main.tsx）注入的依賴放進 context，畫面本體在 JobMapPage
export function App({
  queryClient,
  jobRepository,
  searchPreferencesStore,
  browserServices,
  failureSimulation,
}: AppProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <JobRepositoryContext.Provider value={jobRepository}>
        <BrowserServicesContext.Provider value={browserServices}>
          <FailureSimulationContext.Provider value={failureSimulation}>
            <JobMapPage searchPreferencesStore={searchPreferencesStore} />
          </FailureSimulationContext.Provider>
        </BrowserServicesContext.Provider>
      </JobRepositoryContext.Provider>
    </QueryClientProvider>
  )
}
