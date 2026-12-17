import { useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useModalLayer } from './use-modal-layer'

/**
 * 彈出視窗的版面與層疊順序：
 * - centered：置中的卡片（職缺詳情）
 * - fullScreenOnMobile：手機版全螢幕、桌面版置中（職缺表單）
 * - confirm：置中的確認框，疊在其他彈出視窗之上
 * 「模擬失敗中」提示（z-[70]）永遠在所有彈出視窗之上。
 */
export type ModalDialogLayout = 'centered' | 'fullScreenOnMobile' | 'confirm'

const OVERLAY_CLASS: Record<ModalDialogLayout, string> = {
  centered: 'fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4',
  fullScreenOnMobile:
    'fixed inset-0 z-50 flex bg-white md:items-center md:justify-center md:bg-slate-900/40 md:p-4',
  confirm: 'fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/40 p-4',
}

interface ModalDialogProps {
  readonly layout: ModalDialogLayout
  /** 確認框用 alertdialog，其餘用 dialog */
  readonly role?: 'dialog' | 'alertdialog'
  /** 視窗標題元素的 id */
  readonly labelledBy: string
  readonly describedBy?: string
  /** 在最上層時按 Esc 呼叫；不給時 Esc 不關閉（例如職缺表單，避免誤觸丟掉輸入） */
  readonly onEscape?: () => void
  /** 視窗本體的樣式（大小、圓角、陰影） */
  readonly className: string
  readonly children: ReactNode
}

/**
 * 強制回應的彈出視窗：以 portal 渲染在 body 底下（不受清單面板等層疊環境限制）、蓋上遮罩，
 * 放上彈出視窗層：在最上層時焦點鎖在視窗內，按 Esc 交給 onEscape。
 */
export function ModalDialog({
  layout,
  role = 'dialog',
  labelledBy,
  describedBy,
  onEscape,
  className,
  children,
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  useModalLayer({ containerRef: dialogRef, onEscape })
  return createPortal(
    <div className={OVERLAY_CLASS[layout]}>
      <div
        ref={dialogRef}
        role={role}
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        className={className}
      >
        {children}
      </div>
    </div>,
    document.body,
  )
}
