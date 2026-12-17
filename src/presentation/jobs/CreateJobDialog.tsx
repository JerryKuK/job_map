import type { Job } from '../../domain/job'
import { failureMessage } from '../errors/failure-message'
import { JobFormDialog } from './JobFormDialog'
import { useCreateJob } from './use-job-detail'

interface CreateJobDialogProps {
  /** 新增成功且清單已重新查詢後呼叫 */
  readonly onCreated: (job: Job) => void
  readonly onClose: () => void
}

/** 新增職缺的表單；失敗時依失敗種類顯示訊息，表單內容保留 */
export function CreateJobDialog({ onCreated, onClose }: CreateJobDialogProps) {
  const createJob = useCreateJob()
  return (
    <JobFormDialog
      mode="create"
      onSubmit={(draft) => createJob.mutate(draft, { onSuccess: onCreated })}
      submitting={createJob.isPending}
      submitError={createJob.isError ? failureMessage(createJob.error) : null}
      onClose={onClose}
    />
  )
}
