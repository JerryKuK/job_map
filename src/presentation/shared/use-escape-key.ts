import { useEffect } from 'react'

/**
 * 按 Esc 時呼叫 onEscape（彈出視窗、測試面板關閉用）。
 * enabled 為 false 時不處理，例如上層視窗開著確認框時，Esc 交給確認框。
 */
export function useEscapeKey(onEscape: () => void, enabled = true) {
  useEffect(() => {
    if (!enabled) return
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onEscape()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onEscape, enabled])
}
