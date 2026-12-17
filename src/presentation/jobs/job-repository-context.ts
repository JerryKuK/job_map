import { createContext, useContext } from 'react'
import type { JobRepository } from '../../application/job-repository'

/** 由組裝點注入的職缺資料存取實作 */
export const JobRepositoryContext = createContext<JobRepository | null>(null)

export function useJobRepository(): JobRepository {
  const repository = useContext(JobRepositoryContext)
  if (!repository) {
    throw new Error('useJobRepository 必須在 JobRepositoryContext.Provider 內使用')
  }
  return repository
}
