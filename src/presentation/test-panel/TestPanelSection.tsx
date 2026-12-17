import { useId, type ReactNode } from 'react'

interface TestPanelSectionProps {
  readonly title: string
  readonly children: ReactNode
}

/** 測試面板中的一個區塊；各項設定（重設資料、讀取／寫入失敗、延遲）各自成為一個區塊 */
export function TestPanelSection({ title, children }: TestPanelSectionProps) {
  const headingId = useId()
  return (
    <section aria-labelledby={headingId} className="space-y-2">
      <h3 id={headingId} className="text-sm font-semibold text-slate-900">
        {title}
      </h3>
      {children}
    </section>
  )
}
