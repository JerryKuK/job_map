// 依搜尋中心、搜尋範圍與僱用類型篩選職缺（依 ADR 0001，由 API 端呼叫）
import { distanceKm, type Coordinates } from './coordinates'
import { hasEmploymentType, type Job } from './job'

/** 僱用類型篩選：對應「全部／正職／打工」三個分頁 */
export type EmploymentFilter = 'all' | 'fullTime' | 'partTime'

export const EMPLOYMENT_FILTERS: readonly EmploymentFilter[] = ['all', 'fullTime', 'partTime']

/** 是否為合法的僱用類型篩選（用來檢查保存值、查詢參數等外部輸入） */
export function isEmploymentFilter(value: unknown): value is EmploymentFilter {
  return (EMPLOYMENT_FILTERS as readonly unknown[]).includes(value)
}

export interface JobSearchCriteria {
  readonly center: Coordinates
  /** 搜尋範圍（公里） */
  readonly radiusKm: number
  readonly employmentFilter: EmploymentFilter
}

/** 附上與搜尋中心距離的職缺 */
export interface JobWithDistance {
  readonly job: Job
  readonly distanceKm: number
}

/** 各分頁的筆數 */
export type EmploymentFilterCounts = Readonly<Record<EmploymentFilter, number>>

export interface JobSearchResult {
  /** 依距離由近到遠排序 */
  readonly jobs: readonly JobWithDistance[]
  readonly counts: EmploymentFilterCounts
}

/** 職缺是否符合僱用類型篩選（「全部」分頁一律符合） */
export function matchesEmploymentFilter(job: Job, filter: EmploymentFilter): boolean {
  return filter === 'all' || hasEmploymentType(job, filter)
}

/** 座標是否落在搜尋範圍內；剛好落在邊界上（距離等於搜尋範圍）也算 */
export function isWithinSearchArea(
  location: Coordinates,
  { center, radiusKm }: Pick<JobSearchCriteria, 'center' | 'radiusKm'>,
): boolean {
  return distanceKm(center, location) <= radiusKm
}

export function searchJobs(jobs: readonly Job[], criteria: JobSearchCriteria): JobSearchResult {
  // 距離另外要回傳，這裡直接比較距離；邊界規則與 isWithinSearchArea 相同
  const inRange = jobs
    .map((job) => ({ job, distanceKm: distanceKm(criteria.center, job.location) }))
    .filter((item) => item.distanceKm <= criteria.radiusKm)

  const countOf = (filter: EmploymentFilter) =>
    inRange.filter((item) => matchesEmploymentFilter(item.job, filter)).length

  return {
    jobs: inRange
      .filter((item) => matchesEmploymentFilter(item.job, criteria.employmentFilter))
      .sort((a, b) => a.distanceKm - b.distanceKm),
    counts: { all: countOf('all'), fullTime: countOf('fullTime'), partTime: countOf('partTime') },
  }
}
