import type { Job } from '../../domain/job'
import { failureMessage } from '../errors/failure-message'
import { JobFormDialog } from './JobFormDialog'
import { useUpdateJob } from './use-job-detail'

interface EditJobDialogProps {
  /** 要編輯的職缺；表單以它的內容帶入 */
  readonly job: Job
  /** 更新成功且清單與詳情已重新查詢後呼叫 */
  readonly onUpdated: (job: Job) => void
  readonly onClose: () => void
}

/** 編輯職缺的表單；失敗時依失敗種類顯示訊息，表單內容保留 */
export function EditJobDialog({ job, onUpdated, onClose }: EditJobDialogProps) {
  const updateJob = useUpdateJob()
  return (
    <JobFormDialog
      mode="edit"
      initialJob={job}
      onSubmit={(draft) => updateJob.mutate({ id: job.id, draft }, { onSuccess: onUpdated })}
      submitting={updateJob.isPending}
      submitError={updateJob.isError ? failureMessage(updateJob.error) : null}
      onClose={onClose}
    />
  )
}
