import { useState } from 'react'
import type { JobSearchQuery } from '../../application/job-search-query'
import type { ViewedLocation } from '../../application/map-view'
import type { JobSelection } from './job-selection'
import type { SearchCenter } from '../../application/search-center'
import type { Job } from '../../domain/job'
import {
  savedJobNoticeMessage,
  useSavedJobHiddenReason,
  type SaveAction,
  type SavedJob,
} from './saved-job-notice'

interface JobBrowsingOptions {
  /** 目前的查詢條件：存檔後依它判斷職缺會不會出現在清單 */
  readonly query: JobSearchQuery
  /** 目前的搜尋中心：換了之後，「前往查看」標示的位置就不再顯示 */
  readonly searchCenter: SearchCenter
  /** 切到「全部」分頁（「前往查看」不符合目前分頁的職缺時使用） */
  readonly showAllJobs: () => void
}

/** 畫面上的存檔後提示：要顯示的文字，以及「前往查看」與關閉兩個動作 */
export interface SavedJobNoticeControl {
  readonly message: string
  /** 前往查看：不在搜尋範圍內時把地圖移過去；不符合目前分頁時切到「全部」並選取它 */
  readonly view: () => void
  readonly dismiss: () => void
}

/**
 * 瀏覽職缺時清單與地圖共用的狀態，以及新增、編輯、刪除之後畫面該怎麼反應：
 * - 選取的職缺：清單捲到該筆並標示、地圖移到該標記；每次選取都換成新物件，再選同一筆地圖也會移回去
 * - 手機版底部面板是否展開（桌面版忽略）：選取時一併展開，清單才看得到該筆
 * - 開著詳情的職缺、是否開著新增表單
 * - 存檔後：出現在目前清單就選取它；不在就關掉詳情，改以存檔後提示告知原因
 * - 「前往查看」標示的位置：換搜尋中心或該職缺被刪除時清掉
 */
export function useJobBrowsing({ query, searchCenter, showAllJobs }: JobBrowsingOptions) {
  const hiddenReasonOf = useSavedJobHiddenReason()
  const [selection, setSelection] = useState<JobSelection | null>(null)
  // 預設收合，讓手機版以地圖為主
  const [isListExpanded, setIsListExpanded] = useState(false)
  const [detailJob, setDetailJob] = useState<Job | null>(null)
  const [isCreatingJob, setIsCreatingJob] = useState(false)
  // 存檔後提示與「前往查看」標示的位置都記下當時的搜尋中心：
  // 搜尋中心每次更換都是新物件，換了之後提示與標示就不再顯示
  const [savedJob, setSavedJob] = useState<{
    readonly saved: SavedJob
    readonly searchCenter: SearchCenter
  } | null>(null)
  const [viewedJob, setViewedJob] = useState<{
    readonly jobId: string
    readonly viewedLocation: ViewedLocation
    readonly searchCenter: SearchCenter
  } | null>(null)

  function selectAndReveal(jobId: string) {
    setSelection({ jobId })
    setIsListExpanded(true)
  }

  async function handleSaved(job: Job, action: SaveAction) {
    const reason = await hiddenReasonOf(job, query)
    if (reason === null) {
      setSavedJob(null)
      selectAndReveal(job.id)
      return
    }
    // 詳情若開著就關掉，提示才看得到
    setDetailJob(null)
    setSavedJob({ saved: { job, action, reason }, searchCenter })
  }

  function viewSavedJob({ job, reason }: SavedJob) {
    setSavedJob(null)
    if (reason === 'outOfSearchArea') {
      setViewedJob({
        jobId: job.id,
        viewedLocation: { location: job.location, label: job.title },
        searchCenter,
      })
      return
    }
    showAllJobs()
    selectAndReveal(job.id)
  }

  const clearIfDeleted = <T extends { readonly jobId: string } | null>(
    current: T,
    jobId: string,
  ) => (current?.jobId === jobId ? null : current)

  return {
    selection,
    isListExpanded,
    setListExpanded: setIsListExpanded,
    detailJob,
    isCreatingJob,
    viewedLocation: viewedJob?.searchCenter === searchCenter ? viewedJob.viewedLocation : null,
    savedJobNotice:
      savedJob?.searchCenter === searchCenter
        ? ({
            message: savedJobNoticeMessage(savedJob.saved),
            view: () => viewSavedJob(savedJob.saved),
            dismiss: () => setSavedJob(null),
          } satisfies SavedJobNoticeControl)
        : null,

    /** 點清單中的一筆：選取它並開啟詳情 */
    openJob(job: Job) {
      setSelection({ jobId: job.id })
      setDetailJob(job)
    },
    /** 點地圖標記：選取它，手機版面板若收合就先展開 */
    selectFromMap: selectAndReveal,
    closeDetail: () => setDetailJob(null),
    startCreating: () => setIsCreatingJob(true),
    cancelCreating: () => setIsCreatingJob(false),

    /** 新增成功（清單已重新查詢）後呼叫 */
    jobCreated(job: Job) {
      setIsCreatingJob(false)
      void handleSaved(job, 'created')
    },
    /** 編輯成功（清單已重新查詢）後呼叫 */
    jobUpdated(job: Job) {
      void handleSaved(job, 'updated')
    },
    /** 重設資料成功後呼叫：職缺換成初始資料，選取、存檔後提示與「前往查看」標示的位置都清空 */
    jobsReset() {
      setSelection(null)
      setSavedJob(null)
      setViewedJob(null)
    },
    /**
     * 刪除成功後呼叫：選取中、存檔後提示或「前往查看」的若是這筆就清掉，
     * 不留下指向已不存在職缺的狀態
     */
    jobDeleted(jobId: string) {
      setSelection((current) => clearIfDeleted(current, jobId))
      setSavedJob((current) => (current?.saved.job.id === jobId ? null : current))
      setViewedJob((current) => clearIfDeleted(current, jobId))
    },
  }
}
