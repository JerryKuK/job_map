import type { Job } from '../../domain/job'
import { JobFormDialog } from './JobFormDialog'
import { useCreateJob } from './use-job-detail'

interface CreateJobDialogProps {
  /** 新增成功且清單已重新查詢後呼叫 */
  readonly onCreated: (job: Job) => void
  readonly onClose: () => void
}

/** 新增職缺的表單；失敗時保留表單內容。失敗的分類訊息由工單 13 統一處理，這裡先給一般訊息 */
export function CreateJobDialog({ onCreated, onClose }: CreateJobDialogProps) {
  const createJob = useCreateJob()
  return (
    <JobFormDialog
      mode="create"
      onSubmit={(draft) => createJob.mutate(draft, { onSuccess: onCreated })}
      submitting={createJob.isPending}
      submitError={createJob.isError ? '新增失敗，請稍後再試' : null}
      onClose={onClose}
    />
  )
}
