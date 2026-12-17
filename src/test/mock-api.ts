// 測試用來控制模擬 API 的輔助函式（每個測試結束後由 setup.ts 還原）
import type { ReadFailureMode, WriteFailureMode } from '../application/failure-simulation'
import type { Job } from '../domain/job'
import { updateMockApiSettings } from '../infrastructure/mock-api/config'
import { jobStore } from '../infrastructure/mock-api/handlers'

/** 把模擬 API 的職缺換成指定資料 */
export function givenMockJobs(jobs: readonly Job[]) {
  jobStore.replaceAll(jobs)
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
