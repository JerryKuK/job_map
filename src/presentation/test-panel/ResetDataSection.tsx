import { useState } from 'react'
import { failureMessage } from '../errors/failure-message'
import { ConfirmDialog } from '../shared/ConfirmDialog'
import { TestPanelSection } from './TestPanelSection'
import { useResetJobs } from '../jobs/job-cache'

interface ResetDataSectionProps {
  /** 重設成功、清單已重新查詢後呼叫 */
  readonly onJobsReset: () => void
}

/** 測試面板的「重設資料」：只還原職缺，搜尋範圍與分頁等設定保持不變 */
export function ResetDataSection({ onJobsReset }: ResetDataSectionProps) {
  const resetJobs = useResetJobs(onJobsReset)
  const [isConfirming, setIsConfirming] = useState(false)

  function handleConfirm() {
    setIsConfirming(false)
    resetJobs.mutate()
  }

  return (
    <TestPanelSection title="資料">
      <p className="text-xs text-slate-500">把職缺還原成初始的 100 筆，搜尋範圍與分頁不受影響。</p>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setIsConfirming(true)}
          disabled={resetJobs.isPending}
          className="rounded-md border border-red-200 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
        >
          {resetJobs.isPending ? '重設中…' : '重設資料'}
        </button>
        {resetJobs.isSuccess && (
          <p role="status" className="text-sm text-green-700">
            已還原成初始資料
          </p>
        )}
        {resetJobs.isError && (
          <p role="alert" className="text-sm text-red-700">
            重設失敗：{failureMessage(resetJobs.error)}
          </p>
        )}
      </div>

      {isConfirming && (
        <ConfirmDialog
          title="確定要重設資料？"
          message="所有職缺將還原成初始的 100 筆，新增、編輯、刪除的結果都會消失，此操作無法復原。"
          confirmLabel="確定重設"
          onConfirm={handleConfirm}
          onCancel={() => setIsConfirming(false)}
        />
      )}
    </TestPanelSection>
  )
}
