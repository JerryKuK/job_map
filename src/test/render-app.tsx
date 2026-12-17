// 以與正式版相同的組裝方式渲染整個 App：Axios、Zod、TanStack Query 都跑真的，只有 HTTP 由 MSW 攔截
import { render } from '@testing-library/react'
import { createHttpClient } from '../infrastructure/http-client'
import { createApiJobRepository } from '../infrastructure/job-api-repository'
import { App } from '../presentation/App'
import { createQueryClient } from '../presentation/query-client'

export function renderApp() {
  // 每個測試建立新的 QueryClient，避免快取互相影響
  const queryClient = createQueryClient()
  const jobRepository = createApiJobRepository(createHttpClient())
  return render(<App queryClient={queryClient} jobRepository={jobRepository} />)
}
