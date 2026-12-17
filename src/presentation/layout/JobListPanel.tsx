import { useId, useRef, type PointerEvent, type ReactNode } from 'react'

/** 上拉／下拉超過這個距離（px）才算拖曳，否則視為點一下 */
const DRAG_THRESHOLD_PX = 30

interface JobListPanelProps {
  /** 手機版底部面板是否展開；桌面版不受影響，清單永遠顯示 */
  readonly expanded: boolean
  readonly onExpandedChange: (expanded: boolean) => void
  /** 面板標題列下方的控制項（搜尋範圍、分頁、圖例），收合時仍顯示 */
  readonly controls: ReactNode
  /** 清單本體；手機版收合時隱藏 */
  readonly children: ReactNode
}

/**
 * 職缺清單所在的面板。
 * - 桌面（≥768px）：左側欄，控制項固定在上方，清單在欄內捲動。
 * - 手機（<768px）：地圖下方的底部面板，點握把或上拉展開、下拉收合；收合時只留控制項。
 */
export function JobListPanel({
  expanded,
  onExpandedChange,
  controls,
  children,
}: JobListPanelProps) {
  const listRegionId = useId()
  const dragStartY = useRef<number | null>(null)
  // 拖曳結束後瀏覽器可能仍會送出 click，用這個旗標略過，避免拖曳後又被切換回來
  const ignoreNextClick = useRef(false)

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>) {
    dragStartY.current = event.clientY
    // 上一次拖曳若沒有接著 click，旗標不能留到這一次
    ignoreNextClick.current = false
    // 拖出握把範圍後仍要收到 pointerup。pointer 已不在作用中時 setPointerCapture 會拋出
    // NotFoundError（瀏覽器偶發；jsdom 對 user-event 合成的 pointer 必定如此），此時略過即可
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId)
    } catch {
      // 拿不到 capture 只影響拖出握把範圍的情況，點擊與一般拖曳照常
    }
  }

  function handlePointerUp(event: PointerEvent) {
    if (dragStartY.current === null) return
    const deltaY = event.clientY - dragStartY.current
    dragStartY.current = null
    if (Math.abs(deltaY) < DRAG_THRESHOLD_PX) return
    ignoreNextClick.current = true
    onExpandedChange(deltaY < 0)
  }

  function handleClick() {
    if (ignoreNextClick.current) {
      ignoreNextClick.current = false
      return
    }
    onExpandedChange(!expanded)
  }

  return (
    <section
      aria-label="職缺清單面板"
      className="relative z-10 flex min-h-0 flex-col rounded-t-2xl bg-slate-50 shadow-[0_-4px_16px_rgba(15,23,42,0.12)] max-md:order-last md:h-full md:w-[420px] md:shrink-0 md:rounded-none md:border-r md:border-slate-200 md:shadow-none lg:w-[460px]"
    >
      {/* 握把只在手機版出現：點一下切換，上拉展開、下拉收合 */}
      <button
        type="button"
        aria-label={expanded ? '收合職缺清單' : '展開職缺清單'}
        aria-expanded={expanded}
        aria-controls={listRegionId}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => (dragStartY.current = null)}
        onClick={handleClick}
        className="flex w-full touch-none justify-center pt-2 pb-1 md:hidden"
      >
        <span aria-hidden="true" className="h-1.5 w-10 rounded-full bg-slate-300" />
      </button>
      <div className="px-4 pb-3 md:pt-5">{controls}</div>
      <div
        id={listRegionId}
        className={`overflow-y-auto overscroll-contain px-4 pb-6 max-md:h-[40dvh] md:min-h-0 md:flex-1 ${
          expanded ? '' : 'max-md:hidden'
        }`}
      >
        {children}
      </div>
    </section>
  )
}
