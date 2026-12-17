// 測試用來控制模擬 API 的輔助函式（每個測試結束後由 setup.ts 還原）
import type { Job } from '../domain/job'
import { mockApiConfig } from '../infrastructure/mock-api/config'
import { jobStore } from '../infrastructure/mock-api/handlers'

/** 把模擬 API 的職缺換成指定資料 */
export function givenMockJobs(jobs: readonly Job[]) {
  jobStore.replaceAll(jobs)
}

/** 設定模擬 API 的回應延遲（測試預設為 0） */
export function setMockApiDelay(ms: number) {
  mockApiConfig.delayMs = ms
}
