// 測試用來預先放入瀏覽器保存資料的輔助函式（每個測試結束後由 setup.ts 清空）
import { SEARCH_PREFERENCES_STORAGE_KEY } from '../infrastructure/search-preferences-storage'

/** 模擬上次造訪時保存在瀏覽器中的搜尋偏好原始字串（可以是損壞的內容） */
export function givenStoredSearchPreferences(raw: string) {
  localStorage.setItem(SEARCH_PREFERENCES_STORAGE_KEY, raw)
}
