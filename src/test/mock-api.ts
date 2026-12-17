// 測試用來控制模擬 API 的輔助函式（每個測試結束後由 setup.ts 還原）
import { http, HttpResponse } from 'msw/http'
import type { ReadFailureMode, WriteFailureMode } from '../application/failure-simulation'
import type { Job } from '../domain/job'
import { searchJobs, type EmploymentFilter } from '../domain/job-search'
import { parseJobSearchParams } from '../infrastructure/job-search-params'
import { updateMockApiSettings } from '../infrastructure/mock-api/config'
import { jobStore } from '../infrastructure/mock-api/handlers'
import { server } from '../infrastructure/mock-api/node'

/** 把模擬 API 的職缺換成指定資料 */
export function givenMockJobs(jobs: readonly Job[]) {
  jobStore.replaceAll(jobs)
}

/** 模擬 API 目前保存的全部職缺 */
export function mockApiJobs(): readonly Job[] {
  return jobStore.getAll()
}

/** 模擬 API 目前保存的指定職缺；找不到時為 undefined */
export function mockApiJob(id: string): Job | undefined {
  return jobStore.findById(id)
}

/** 設定模擬 API 的回應延遲（測試預設為 0） */
export function setMockApiDelay(ms: number) {
  updateMockApiSettings({ delayMs: ms })
}

/** 設定模擬 API 對「讀取」（GET）的回應方式，與測試面板的「讀取」選單走同一份設定 */
export function givenReadFailure(mode: ReadFailureMode) {
  updateMockApiSettings({ read: mode })
}

/** 設定模擬 API 對「寫入」（POST／PUT／DELETE 與重設資料）的回應方式 */
export function givenWriteFailure(mode: WriteFailureMode) {
  updateMockApiSettings({ write: mode })
}

/**
 * 讓模擬 API 查詢職缺時不理會請求的搜尋範圍，一律以 radiusKm 公里篩選。
 * 用來確認畫面依 API 的回應判斷結果，而不是自己在前端重算距離（ADR 0001）。
 */
export function givenSearchApiUsesRadius(radiusKm: number) {
  server.use(
    http.get('/api/jobs', ({ request }) => {
      const query = parseJobSearchParams(new URL(request.url).searchParams)
      if (!query) return undefined
      return HttpResponse.json(searchJobs(jobStore.getAll(), { ...query, radiusKm }))
    }),
  )
}

/** 讓模擬 API 只有查詢指定分頁的職缺時回應伺服器錯誤，其他請求照常 */
export function givenSearchFailsFor(employmentFilter: EmploymentFilter) {
  server.use(
    http.get('/api/jobs', ({ request }) => {
      const query = parseJobSearchParams(new URL(request.url).searchParams)
      if (query?.employmentFilter !== employmentFilter) return undefined
      return HttpResponse.json({ message: '模擬的伺服器錯誤' }, { status: 500 })
    }),
  )
}
