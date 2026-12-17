import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import type { JobRepository } from '../application/job-repository'
import { createDefaultJobSearchQuery } from '../application/job-search-query'
import { EmploymentTabs } from './jobs/EmploymentTabs'
import { JobList } from './jobs/JobList'
import { JobRepositoryContext } from './jobs/job-repository-context'

interface AppProps {
  readonly queryClient: QueryClient
  readonly jobRepository: JobRepository
}

// JobMap 的根元件；依賴由組裝點（main.tsx）注入
export function App({ queryClient, jobRepository }: AppProps) {
  // 搜尋中心與搜尋範圍目前固定為預設值，後續工單（04、06）再接上操作
  const [query, setQuery] = useState(createDefaultJobSearchQuery)

  return (
    <QueryClientProvider client={queryClient}>
      <JobRepositoryContext.Provider value={jobRepository}>
        <main className="min-h-screen bg-slate-50 text-slate-800">
          <div className="mx-auto max-w-xl px-4 py-6">
            <h1 className="text-2xl font-bold">JobMap 地圖找工作</h1>
            <p className="mt-1 mb-4 text-sm text-slate-500">
              台北車站周邊 {query.radiusKm} 公里內的職缺
            </p>
            <EmploymentTabs
              query={query}
              onChange={(employmentFilter) => setQuery((prev) => ({ ...prev, employmentFilter }))}
            />
            <JobList query={query} />
          </div>
        </main>
      </JobRepositoryContext.Provider>
    </QueryClientProvider>
  )
}
