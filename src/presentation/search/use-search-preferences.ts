import { useState } from 'react'
import type {
  SearchPreferences,
  SearchPreferencesStore,
} from '../../application/search-preferences'

/**
 * 目前的搜尋偏好（搜尋範圍與分頁）。初始值從保存處讀回，每次更新都會立刻寫回，
 * 只更新其中一個欄位時另一個欄位保持原值。
 */
export function useSearchPreferences(store: SearchPreferencesStore) {
  const [preferences, setPreferences] = useState(() => store.load())

  const updatePreferences = (changes: Partial<SearchPreferences>) => {
    const next = { ...preferences, ...changes }
    setPreferences(next)
    store.save(next)
  }

  return [preferences, updatePreferences] as const
}
