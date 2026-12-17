// 把搜尋偏好存進瀏覽器的 localStorage，重新整理後沿用
import {
  parseSearchPreferences,
  type SearchPreferencesStore,
} from '../application/search-preferences'

export const SEARCH_PREFERENCES_STORAGE_KEY = 'jobmap.searchPreferences'

export function createLocalStorageSearchPreferencesStore(
  storage: Storage = window.localStorage,
): SearchPreferencesStore {
  return {
    load() {
      let raw: unknown = undefined
      try {
        const text = storage.getItem(SEARCH_PREFERENCES_STORAGE_KEY)
        raw = text === null ? undefined : JSON.parse(text)
      } catch {
        // JSON 損壞或無法存取儲存空間：當作沒有保存值，交給 parse 回到預設值
      }
      return parseSearchPreferences(raw)
    },
    save(preferences) {
      try {
        storage.setItem(SEARCH_PREFERENCES_STORAGE_KEY, JSON.stringify(preferences))
      } catch {
        // 儲存空間已滿或被停用（例如無痕模式限制）時只是不保存，不影響目前的操作
      }
    },
  }
}
