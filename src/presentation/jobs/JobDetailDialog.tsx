import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import { JobNotFoundError } from '../../application/errors'
import type { Job } from '../../domain/job'
import { failureMessage } from '../errors/failure-message'
import { ConfirmDialog } from './ConfirmDialog'
import { EditJobDialog } from './EditJobDialog'
import {
  EMPLOYMENT_TYPE_BADGE_STYLES,
  EMPLOYMENT_TYPE_LABELS,
  formatPostedAt,
  formatSalaryRange,
} from './format'
import { useDeleteJob, useJobDetail } from './use-job-detail'

/**
 * 讀取最新內容失敗：依失敗種類顯示共用的錯誤訊息並提供「重試」；
 * 找不到職缺時直接說明原因（重試也不會有結果，不提供按鈕）
 */
function LoadErrorMessage({
  error,
  onRetry,
  retrying,
}: {
  error: Error
  onRetry: () => void
  retrying: boolean
}) {
  const notFound = error instanceof JobNotFoundError
  return (
    <div
      role="alert"
      className="flex items-center gap-2 rounded bg-red-50 px-3 py-2 text-sm text-red-700"
    >
      <p className="mr-auto">
        {notFound ? error.message : `無法載入最新的職缺內容：${failureMessage(error)}`}
      </p>
      {!notFound && (
        <button
          type="button"
          onClick={onRetry}
          disabled={retrying}
          className="shrink-0 rounded-md bg-red-700 px-3 py-1 text-xs font-medium text-white hover:bg-red-800 disabled:opacity-50"
        >
          {retrying ? '重試中…' : '重試'}
        </button>
      )}
    </div>
  )
}

function DeleteErrorMessage({ error }: { error: Error }) {
  return (
    <p role="alert" className="mr-auto text-sm text-red-700">
      刪除失敗：{failureMessage(error)}
    </p>
  )
}

interface JobDetailDialogProps {
  /** 從清單點開的職缺；詳情會再向 API 取得最新內容 */
  readonly job: Job
  readonly onClose: () => void
  /** 編輯存檔成功（清單與詳情已重新查詢）後呼叫 */
  readonly onUpdated?: (job: Job) => void
  /** 刪除成功（清單已重新查詢）後、關閉詳情前呼叫 */
  readonly onDeleted?: (jobId: string) => void
}

/**
 * 職缺詳情（置中的彈出視窗）；底部的操作列放編輯與刪除。編輯時以編輯表單取代詳情，存檔或取消後回到詳情。
 * 以 portal 渲染在 body 底下：清單面板自成層疊環境，留在裡面會被齒輪按鈕等浮動元件蓋過。
 */
export function JobDetailDialog({
  job: initialJob,
  onClose,
  onUpdated,
  onDeleted,
}: JobDetailDialogProps) {
  const titleId = useId()
  const { data: job = initialJob, error: loadError, refetch, isFetching } = useJobDetail(initialJob)
  const deleteJob = useDeleteJob()
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false)
  const [isEditing, setIsEditing] = useState(false)

  // 按 Esc 關閉；確認框或編輯表單開著時不關閉詳情
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !isConfirmingDelete && !isEditing) onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose, isConfirmingDelete, isEditing])

  function handleConfirmDelete() {
    setIsConfirmingDelete(false)
    // 清單重新查詢完成後才關閉詳情，被刪除的職缺會同時從清單消失
    deleteJob.mutate(job.id, {
      onSuccess: () => {
        onDeleted?.(job.id)
        onClose()
      },
    })
  }

  function handleUpdated(updated: Job) {
    setIsEditing(false)
    onUpdated?.(updated)
  }

  if (isEditing) {
    return <EditJobDialog job={job} onUpdated={handleUpdated} onClose={() => setIsEditing(false)} />
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex max-h-full w-full max-w-lg flex-col rounded-xl bg-white shadow-xl"
      >
        <header className="flex items-start justify-between gap-3 border-b border-slate-200 p-5">
          <div className="min-w-0">
            <h2 id={titleId} className="text-xl font-bold text-slate-900">
              {job.title}
            </h2>
            <p className="text-sm text-slate-600">{job.companyName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            autoFocus
            className="shrink-0 rounded px-2 py-1 text-sm text-slate-500 hover:bg-slate-100"
          >
            關閉
          </button>
        </header>

        <div className="space-y-4 overflow-y-auto p-5 text-sm text-slate-700">
          {loadError && (
            <LoadErrorMessage
              error={loadError}
              onRetry={() => void refetch()}
              retrying={isFetching}
            />
          )}
          <div className="flex flex-wrap gap-2">
            {job.employmentTypes.map((type) => (
              <span
                key={type}
                className={`rounded px-2 py-0.5 text-xs font-medium ${EMPLOYMENT_TYPE_BADGE_STYLES[type]}`}
              >
                {EMPLOYMENT_TYPE_LABELS[type]}
              </span>
            ))}
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
            <dt className="text-slate-500">薪資</dt>
            <dd className="space-y-0.5">
              {job.salary.monthly && <p>{formatSalaryRange('月薪', job.salary.monthly)}</p>}
              {job.salary.hourly && <p>{formatSalaryRange('時薪', job.salary.hourly)}</p>}
            </dd>
            <dt className="text-slate-500">地址</dt>
            <dd>{job.address}</dd>
            <dt className="text-slate-500">刊登時間</dt>
            <dd>
              <time dateTime={job.postedAt}>{formatPostedAt(job.postedAt)}</time>
            </dd>
          </dl>
          <section>
            <h3 className="mb-1 font-semibold text-slate-900">職缺描述</h3>
            <p className="whitespace-pre-line">{job.description}</p>
          </section>
        </div>

        <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 p-4">
          {deleteJob.error && <DeleteErrorMessage error={deleteJob.error} />}
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            disabled={deleteJob.isPending}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            編輯
          </button>
          <button
            type="button"
            onClick={() => setIsConfirmingDelete(true)}
            disabled={deleteJob.isPending}
            className="rounded-md border border-red-200 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
          >
            {deleteJob.isPending ? '刪除中…' : '刪除'}
          </button>
        </footer>
      </div>

      {isConfirmingDelete && (
        <ConfirmDialog
          title="確定要刪除這筆職缺？"
          message={`「${job.title}」刪除後無法復原。`}
          confirmLabel="確定刪除"
          onConfirm={handleConfirmDelete}
          onCancel={() => setIsConfirmingDelete(false)}
        />
      )}
    </div>,
    document.body,
  )
}
