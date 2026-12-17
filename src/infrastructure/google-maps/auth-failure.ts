// 金鑰無效的偵測：金鑰錯誤、未啟用 API 或網址不符時，Google 的腳本仍會載入成功，
// 之後才呼叫全域的 window.gm_authFailure()。@vis.gl/react-google-maps 沒有掛這個回呼，需自行處理。
import { useSyncExternalStore } from 'react'

declare global {
  interface Window {
    gm_authFailure?: () => void
  }
}

let failed = false
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  // 在第一次有地圖訂閱時才掛上，避免模組載入時就改動全域
  window.gm_authFailure = () => {
    failed = true
    listeners.forEach((notify) => notify())
  }
  return () => {
    listeners.delete(listener)
  }
}

/** Google 是否已回報金鑰驗證失敗（失敗後整頁都不會恢復，需修正金鑰後重新整理） */
export function useGoogleMapsAuthFailed(): boolean {
  return useSyncExternalStore(subscribe, () => failed)
}

/** 測試用：還原成未失敗 */
export function resetGoogleMapsAuthFailure() {
  failed = false
}
