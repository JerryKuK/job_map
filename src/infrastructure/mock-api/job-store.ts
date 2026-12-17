// 模擬 API 保存職缺的地方。handlers 只透過 JobStore 介面存取，
// 實作見 local-storage-job-store.ts
import type { Job } from '../../domain/job'

export interface JobStore {
  getAll(): readonly Job[]
  /** 找不到時回傳 undefined */
  findById(id: string): Job | undefined
  /** 加入一筆職缺 */
  add(job: Job): void
  /** 以同識別碼的職缺整筆取代原本的內容；找不到時回傳 false */
  replace(job: Job): boolean
  /** 刪除指定職缺；找不到時回傳 false */
  remove(id: string): boolean
  replaceAll(jobs: readonly Job[]): void
}
