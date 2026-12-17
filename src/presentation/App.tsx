import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import type { JobRepository } from '../application/job-repository'
import { createDefaultJobSearchQuery } from '../application/job-search-query'
import type { SearchPreferencesStore } from '../application/search-preferences'
import { EmploymentTabs } from './jobs/EmploymentTabs'
import { JobList } from './jobs/JobList'
import { JobRepositoryContext } from './jobs/job-repository-context'
import { SearchRadiusSlider } from './search/SearchRadiusSlider'
import { useSearchPreferences } from './search/use-search-preferences'
import { TestPanel } from './test-panel/TestPanel'

interface AppProps {
  readonly queryClient: QueryClient
  readonly jobRepository: JobRepository
  readonly searchPreferencesStore: SearchPreferencesStore
}

// JobMap 的根元件；依賴由組裝點（main.tsx）注入
export function App({ queryClient, jobRepository, searchPreferencesStore }: AppProps) {
  // 搜尋範圍與分頁來自保存的搜尋偏好；搜尋中心目前固定為預設位置，工單 06 再接上操作
  const [baseQuery] = useState(createDefaultJobSearchQuery)
  const [preferences, updatePreferences] = useSearchPreferences(searchPreferencesStore)
  const query = { ...baseQuery, ...preferences }
  const changeRadius = (radiusKm: number) => updatePreferences({ radiusKm })

  return (
    <QueryClientProvider client={queryClient}>
      <JobRepositoryContext.Provider value={jobRepository}>
        <main className="min-h-screen bg-slate-50 text-slate-800">
          <div className="mx-auto max-w-xl px-4 py-6">
            <h1 className="text-2xl font-bold">JobMap 地圖找工作</h1>
            <p className="mt-1 mb-4 text-sm text-slate-500">
              台北車站周邊 {query.radiusKm} 公里內的職缺
            </p>
            <div className="mb-4">
              <SearchRadiusSlider radiusKm={query.radiusKm} onChange={changeRadius} />
            </div>
            <EmploymentTabs
              query={query}
              onChange={(employmentFilter) => updatePreferences({ employmentFilter })}
            />
            <JobList query={query} />
          </div>
        </main>
        <TestPanel />
      </JobRepositoryContext.Provider>
    </QueryClientProvider>
  )
}
