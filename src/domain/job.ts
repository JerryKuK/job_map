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

/** 職缺中由刊登者填寫的部分；識別碼與刊登時間由 API 產生 */
export type JobDraft = Omit<Job, 'id' | 'postedAt'>

/** 薪資區間不合規則的原因 */
export type SalaryRangeViolation = 'minNotPositiveInteger' | 'maxNotPositiveInteger' | 'minAboveMax'

/** 薪資金額是否有效：新台幣正整數 */
export function isValidSalaryAmount(amount: number): boolean {
  return Number.isInteger(amount) && amount > 0
}

/** 檢查薪資區間：最低與最高皆為新台幣正整數，且最低不高於最高；符合時回傳 null */
export function salaryRangeViolation(range: SalaryRange): SalaryRangeViolation | null {
  if (!isValidSalaryAmount(range.min)) return 'minNotPositiveInteger'
  if (!isValidSalaryAmount(range.max)) return 'maxNotPositiveInteger'
  if (range.min > range.max) return 'minAboveMax'
  return null
}

/** 僱用類型與薪資組合不合規則的原因 */
export type SalaryRuleViolation =
  | 'noEmploymentType'
  | 'monthlyRequired'
  | 'monthlyNotAllowed'
  | 'monthlyInvalid'
  | 'hourlyRequired'
  | 'hourlyNotAllowed'
  | 'hourlyInvalid'

/**
 * 檢查僱用類型與薪資的組合：至少一種僱用類型；包含正職時必有月薪、包含打工時必有時薪；
 * 不包含某僱用類型時不得保留該組薪資；每組薪資區間本身也要有效。全部符合時回傳空陣列。
 */
export function salaryRuleViolations(
  employmentTypes: readonly EmploymentType[],
  salary: Salary,
): SalaryRuleViolation[] {
  if (employmentTypes.length === 0) return ['noEmploymentType']
  const violations: SalaryRuleViolation[] = []
  function check(
    included: boolean,
    range: SalaryRange | undefined,
    required: SalaryRuleViolation,
    notAllowed: SalaryRuleViolation,
    invalid: SalaryRuleViolation,
  ) {
    if (included && !range) violations.push(required)
    else if (!included && range) violations.push(notAllowed)
    else if (range && salaryRangeViolation(range)) violations.push(invalid)
  }
  check(
    employmentTypes.includes('fullTime'),
    salary.monthly,
    'monthlyRequired',
    'monthlyNotAllowed',
    'monthlyInvalid',
  )
  check(
    employmentTypes.includes('partTime'),
    salary.hourly,
    'hourlyRequired',
    'hourlyNotAllowed',
    'hourlyInvalid',
  )
  return violations
}

/** 職缺是否屬於指定的僱用類型 */
export function hasEmploymentType(job: Job, type: EmploymentType): boolean {
  return job.employmentTypes.includes(type)
}
