// 模擬 API 把職缺保存在瀏覽器 localStorage 的 JobStore 實作（ADR 0001）
// 刻意不在記憶體快取：每次操作都從 localStorage 讀寫，重新整理前後看到的永遠是同一份資料
import * as z from 'zod'
import type { Job } from '../../domain/job'
import { jobSchema } from '../job-api-schema'
import type { JobStore } from './job-store'

export const JOBS_STORAGE_KEY = 'jobmap.jobs'

const storedJobsSchema = z.array(jobSchema)

/**
 * @param storage 保存職缺的儲存空間（預設為瀏覽器的 localStorage）
 * @param createInitialJobs 產生初始資料；沒有保存值或保存值格式不符時使用
 */
export function createLocalStorageJobStore(
  createInitialJobs: () => readonly Job[],
  storage: Storage = window.localStorage,
): JobStore {
  function save(jobs: readonly Job[]) {
    try {
      storage.setItem(JOBS_STORAGE_KEY, JSON.stringify(jobs))
    } catch {
      // 儲存空間已滿或被停用時只是不保存，不影響這次請求的回應
    }
  }

  /** 讀回保存的職缺；沒有保存值、JSON 損壞或格式不符時還原成初始資料並寫回 */
  function load(): readonly Job[] {
    try {
      const text = storage.getItem(JOBS_STORAGE_KEY)
      if (text !== null) {
        const parsed = storedJobsSchema.safeParse(JSON.parse(text))
        if (parsed.success) return parsed.data
      }
    } catch {
      // JSON 損壞或無法存取儲存空間：當作沒有保存值
    }
    const initialJobs = createInitialJobs()
    save(initialJobs)
    return initialJobs
  }

  return {
    getAll: load,
    findById: (id) => load().find((job) => job.id === id),
    add: (job) => save([...load(), job]),
    replace(job) {
      const jobs = load()
      if (!jobs.some((stored) => stored.id === job.id)) return false
      save(jobs.map((stored) => (stored.id === job.id ? job : stored)))
      return true
    },
    remove(id) {
      const jobs = load()
      const next = jobs.filter((job) => job.id !== id)
      if (next.length === jobs.length) return false
      save(next)
      return true
    },
    replaceAll: save,
  }
}
