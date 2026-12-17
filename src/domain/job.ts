// 職缺與其組成：僱用類型、薪資
import type { Coordinates } from './coordinates'

/** 僱用類型：正職（月薪）或打工（時薪） */
export type EmploymentType = 'fullTime' | 'partTime'

/** 薪資區間（新台幣正整數，最低不高於最高） */
export interface SalaryRange {
  readonly min: number
  readonly max: number
}

/** 薪資：包含正職時有月薪區間，包含打工時有時薪區間 */
export interface Salary {
  readonly monthly?: SalaryRange
  readonly hourly?: SalaryRange
}

/** 職缺 */
export interface Job {
  readonly id: string
  readonly title: string
  readonly companyName: string
  /** 非空集合，可同時包含正職與打工 */
  readonly employmentTypes: readonly EmploymentType[]
  readonly salary: Salary
  readonly address: string
  readonly location: Coordinates
  readonly description: string
  /** 刊登時間（ISO 8601） */
  readonly postedAt: string
}

/** 職缺是否屬於指定的僱用類型 */
export function hasEmploymentType(job: Job, type: EmploymentType): boolean {
  return job.employmentTypes.includes(type)
}
