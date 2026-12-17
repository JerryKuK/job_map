// 模擬 API 保存職缺的地方。handlers 只透過 JobStore 介面存取，
// 工單 12 改存 localStorage 時只需提供另一個實作，不必改動 handlers
import type { Job } from '../../domain/job'

export interface JobStore {
  getAll(): readonly Job[]
  /** 找不到時回傳 undefined */
  findById(id: string): Job | undefined
  /** 刪除指定職缺；找不到時回傳 false */
  remove(id: string): boolean
  replaceAll(jobs: readonly Job[]): void
}

/** 只存在記憶體的實作：重新整理後還原成初始資料 */
export function createInMemoryJobStore(initialJobs: readonly Job[]): JobStore {
  let jobs = [...initialJobs]
  return {
    getAll: () => jobs,
    findById: (id) => jobs.find((job) => job.id === id),
    remove(id) {
      const next = jobs.filter((job) => job.id !== id)
      const removed = next.length !== jobs.length
      jobs = next
      return removed
    },
    replaceAll(next) {
      jobs = [...next]
    },
  }
}
