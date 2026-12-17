import { useEffect, useId, useState } from 'react'
import { FailureSettingsSection } from './FailureSettingsSection'
import { ResetDataSection } from './ResetDataSection'

/** 齒輪圖示 */
function GearIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="h-5 w-5"
    >
      <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </svg>
  )
}

/**
 * 畫面角落的齒輪按鈕與測試面板，所有人都看得到。
 * 面板不遮住畫面（非強制回應），方便一邊調整設定一邊觀察結果；
 */
export function TestPanel() {
  const [isOpen, setIsOpen] = useState(false)
  // 子區塊的確認框開著時，Esc 交給確認框處理
  const [isConfirming, setIsConfirming] = useState(false)
  const titleId = useId()

  function toggle() {
    setIsOpen((open) => !open)
    setIsConfirming(false)
  }

  useEffect(() => {
    if (!isOpen) return
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !isConfirming) setIsOpen(false)
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, isConfirming])

  return (
    // 手機版放地圖左上角（右上是縮放控制項、下方是底部清單面板），面板往下展開；
    // 桌面版放右下角（地圖區的右下角沒有其他控制項），面板往上展開
    <div className="fixed top-3 left-3 z-40 flex flex-col-reverse items-start gap-2 md:top-auto md:right-4 md:bottom-4 md:left-auto md:flex-col md:items-end">
      {isOpen && (
        <div
          role="dialog"
          aria-labelledby={titleId}
          className="max-h-[calc(100dvh-5rem)] w-72 max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl"
        >
          <header className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <h2 id={titleId} className="font-semibold text-slate-900">
              測試面板
            </h2>
            <button
              type="button"
              onClick={toggle}
              className="rounded px-2 py-1 text-sm text-slate-500 hover:bg-slate-100"
            >
              關閉
            </button>
          </header>
          <div className="space-y-5 p-4">
            <FailureSettingsSection />
            <ResetDataSection onConfirmingChange={setIsConfirming} />
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={toggle}
        aria-label={isOpen ? '關閉測試面板' : '開啟測試面板'}
        aria-expanded={isOpen}
        className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-md hover:bg-slate-50"
      >
        <GearIcon />
      </button>
    </div>
  )
}
