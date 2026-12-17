// 測試用來預先放入瀏覽器保存資料的輔助函式（每個測試結束後由 setup.ts 清空）
import { vi } from 'vitest'
import type { Job } from '../domain/job'
import {
  createLocalStorageJobStore,
  JOBS_STORAGE_KEY,
} from '../infrastructure/mock-api/local-storage-job-store'
import { SEARCH_PREFERENCES_STORAGE_KEY } from '../infrastructure/search-preferences-storage'

/** 模擬上次造訪時保存在瀏覽器中的搜尋偏好原始字串（可以是損壞的內容） */
export function givenStoredSearchPreferences(raw: string) {
  localStorage.setItem(SEARCH_PREFERENCES_STORAGE_KEY, raw)
}

/** 模擬上次造訪時模擬 API 保存在瀏覽器中的職缺原始字串（可以是損壞的內容） */
export function givenStoredJobs(raw: string) {
  localStorage.setItem(JOBS_STORAGE_KEY, raw)
}

/** 讀回模擬 API 保存在瀏覽器中的某筆職缺（相當於重新整理後再讀取）；找不到時為 undefined */
export function storedJob(id: string): Job | undefined {
  return createLocalStorageJobStore(() => []).findById(id)
}

/**
 * 模擬瀏覽器的儲存空間已滿：之後任何寫入都失敗（讀取照常）。
 * 回傳的函式用來恢復；測試結束前一定要呼叫，否則會影響後面的測試。
 */
export function givenStorageFull(): () => void {
  const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('儲存空間已滿', 'QuotaExceededError')
  })
  return () => setItem.mockRestore()
}
