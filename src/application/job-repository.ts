// 職缺資料存取的介面；實作在 infrastructure，presentation 只依賴這個介面
import type { Job, JobDraft } from '../domain/job'
import type { JobSearchResult } from '../domain/job-search'
import type { JobSearchQuery } from './job-search-query'

export interface RequestOptions {
  /** 取消請求用（TanStack Query 會在查詢條件改變時中止舊請求） */
  readonly signal?: AbortSignal
}

export interface JobRepository {
  /** 查詢搜尋範圍內符合僱用類型篩選的職缺，依距離排序並附上各分頁筆數 */
  search(query: JobSearchQuery, options?: RequestOptions): Promise<JobSearchResult>
  /** 取得單筆職缺；不存在時拋出 JobNotFoundError */
  getById(id: string, options?: RequestOptions): Promise<Job>
  /** 新增職缺；識別碼與刊登時間由 API 產生，回傳新增後的職缺 */
  create(draft: JobDraft): Promise<Job>
  /** 以新內容取代職缺；識別碼與刊登時間不變，回傳更新後的職缺。不存在時拋出 JobNotFoundError */
  update(id: string, draft: JobDraft): Promise<Job>
  /** 刪除職缺；不存在時拋出 JobNotFoundError */
  delete(id: string): Promise<void>
  /** 把職缺還原成初始資料（不影響搜尋偏好等其他保存的設定） */
  resetAll(): Promise<void>
}
