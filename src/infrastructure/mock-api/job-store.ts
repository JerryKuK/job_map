// 模擬 API 保存職缺的地方。handlers 只透過 JobStore 介面存取，
// 工單 12 改存 localStorage 時只需提供另一個實作，不必改動 handlers
import type { Job } from '../../domain/job'

export interface JobStore {
  getAll(): readonly Job[]
  replaceAll(jobs: readonly Job[]): void
}

/** 只存在記憶體的實作：重新整理後還原成初始資料 */
export function createInMemoryJobStore(initialJobs: readonly Job[]): JobStore {
  let jobs = [...initialJobs]
  return {
    getAll: () => jobs,
    replaceAll(next) {
      jobs = [...next]
    },
  }
}
