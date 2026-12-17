import { useEffect, useRef, type RefObject } from 'react'

/**
 * 彈出視窗層：同時開著的彈出視窗（詳情、表單、確認框、測試面板）依開啟順序疊起來，
 * 按鍵只交給最上層那一個：Esc 由它決定怎麼處理，Tab 與 Shift+Tab 只在它裡面循環。
 * 呼叫端不必知道自己上面還有沒有別的視窗。
 */
interface ModalLayerOptions {
  /** 焦點鎖在這個容器內；不給時不鎖定，例如不遮住畫面的測試面板 */
  readonly containerRef?: RefObject<HTMLElement | null>
  /** 最上層時按 Esc 呼叫；不給時 Esc 什麼都不做，也不會交給下層 */
  readonly onEscape?: () => void
  /** false 時不算開著，例如收起來的測試面板；預設 true */
  readonly open?: boolean
}

interface Layer {
  readonly options: RefObject<ModalLayerOptions>
}

const layers: Layer[] = []

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]',
].join(',')

function focusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) => element.tabIndex >= 0,
  )
}

// 每次按鍵時才讀取可聚焦元素，視窗內容變動（例如勾選後多出欄位）也能正確處理
function trapFocus(event: KeyboardEvent, container: HTMLElement) {
  const elements = focusableElements(container)
  if (elements.length === 0) {
    event.preventDefault()
    return
  }
  const first = elements[0]
  const last = elements[elements.length - 1]
  const active = document.activeElement
  const outside = !container.contains(active)
  if (event.shiftKey && (outside || active === first)) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && (outside || active === last)) {
    event.preventDefault()
    first.focus()
  }
}

// 整份文件只掛一個監聽器，避免多個視窗各自聽到同一次按鍵
function handleKeyDown(event: KeyboardEvent) {
  const top = layers.at(-1)
  if (!top) return
  const { containerRef, onEscape } = top.options.current
  if (event.key === 'Escape') {
    onEscape?.()
  } else if (event.key === 'Tab' && containerRef?.current) {
    trapFocus(event, containerRef.current)
  }
}

/**
 * 把呼叫的視窗放上彈出視窗層。開啟（掛載或 open 變成 true）時疊到最上層，關閉時移除。
 * 先後以開啟的時間為準：在已開著的視窗上再開的視窗，一定在它上面。
 */
export function useModalLayer(options: ModalLayerOptions) {
  // 存最新的設定，讓 onEscape 每次換新函式時不必重新登記（重新登記會把下層搬到最上層）
  const latest = useRef(options)
  useEffect(() => {
    latest.current = options
  })
  const open = options.open ?? true
  useEffect(() => {
    if (!open) return
    const layer: Layer = { options: latest }
    layers.push(layer)
    if (layers.length === 1) document.addEventListener('keydown', handleKeyDown)
    return () => {
      layers.splice(layers.indexOf(layer), 1)
      if (layers.length === 0) document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])
}
