// 測試用來控制模擬 API 的輔助函式（每個測試結束後由 setup.ts 還原）
import { http, HttpResponse } from 'msw/http'
import type { Job } from '../domain/job'
import { mockApiConfig } from '../infrastructure/mock-api/config'
import { jobStore } from '../infrastructure/mock-api/handlers'
import { server } from '../infrastructure/mock-api/node'

/** 把模擬 API 的職缺換成指定資料 */
export function givenMockJobs(jobs: readonly Job[]) {
  jobStore.replaceAll(jobs)
}

/** 設定模擬 API 的回應延遲（測試預設為 0） */
export function setMockApiDelay(ms: number) {
  mockApiConfig.delayMs = ms
}

/** 讓模擬 API 的「重設資料」回應伺服器錯誤（工單 13 的測試面板失敗設定完成前的暫時做法） */
export function givenResetJobsFails() {
  server.use(http.post('/api/jobs/reset', () => HttpResponse.json({}, { status: 500 })))
}

/** 讓模擬 API 的下一次「新增職缺」回應伺服器錯誤（工單 13 的測試面板失敗設定完成前的暫時做法） */
export function givenCreateJobFailsOnce() {
  server.use(http.post('/api/jobs', () => HttpResponse.json({}, { status: 500 }), { once: true }))
}

/** 讓模擬 API 的下一次「更新職缺」回應伺服器錯誤（工單 13 的測試面板失敗設定完成前的暫時做法） */
export function givenUpdateJobFailsOnce() {
  server.use(
    http.put('/api/jobs/:id', () => HttpResponse.json({}, { status: 500 }), { once: true }),
  )
}
