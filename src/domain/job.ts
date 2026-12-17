// 職缺與其組成：僱用類型、薪資
import { isValidCoordinates, type Coordinates } from './coordinates'

/** 僱用類型：正職（月薪）或打工（時薪） */
export type EmploymentType = 'fullTime' | 'partTime'

export const EMPLOYMENT_TYPES: readonly EmploymentType[] = ['fullTime', 'partTime']

/** 薪資區間（新台幣正整數，最低不高於最高） */
export interface SalaryRange {
  readonly min: number
  readonly max: number
}

/** 薪資的兩種計酬方式：月薪、時薪 */
export type SalaryKind = 'monthly' | 'hourly'

/** 僱用類型對應的計酬方式：正職以月薪、打工以時薪計酬 */
export const SALARY_KIND_OF: Readonly<Record<EmploymentType, SalaryKind>> = {
  fullTime: 'monthly',
  partTime: 'hourly',
}

/** 薪資：包含正職時有月薪區間，包含打工時有時薪區間 */
export type Salary = { readonly [kind in SalaryKind]?: SalaryRange }

/** 職缺的僱用類型組合：只有正職、只有打工、兩者皆是 */
export type EmploymentCombination = EmploymentType | 'both'

export function employmentCombinationOf(
  employmentTypes: readonly EmploymentType[],
): EmploymentCombination {
  const fullTime = employmentTypes.includes('fullTime')
  const partTime = employmentTypes.includes('partTime')
  if (fullTime && partTime) return 'both'
  return fullTime ? 'fullTime' : 'partTime'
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

/** 刊登者填寫的文字欄位 */
export type JobTextField = 'title' | 'companyName' | 'address' | 'description'

/** 各文字欄位的字數上限：職缺內容不可無限制地增長 */
export const JOB_TEXT_MAX_LENGTH: Readonly<Record<JobTextField, number>> = {
  title: 100,
  companyName: 100,
  address: 200,
  description: 5000,
}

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
  for (const type of EMPLOYMENT_TYPES) {
    const kind = SALARY_KIND_OF[type]
    const included = employmentTypes.includes(type)
    const range = salary[kind]
    if (included && !range) violations.push(`${kind}Required`)
    else if (!included && range) violations.push(`${kind}NotAllowed`)
    else if (range && salaryRangeViolation(range)) violations.push(`${kind}Invalid`)
  }
  return violations
}

const JOB_TEXT_FIELDS: readonly JobTextField[] = ['title', 'companyName', 'address', 'description']

/** 一份職缺內容不合規則之處 */
export interface JobTextViolation {
  readonly field: JobTextField
  readonly rule: 'required' | 'tooLong'
}

export type JobDraftViolation =
  | JobTextViolation
  | { readonly field: 'location'; readonly rule: 'outOfRange' }
  | { readonly field: 'salary'; readonly rule: SalaryRuleViolation }

/** 檢查文字欄位：去掉頭尾空白後不可為空、不可超過字數上限。全部符合時回傳空陣列。 */
export function jobTextViolations(texts: Pick<JobDraft, JobTextField>): JobTextViolation[] {
  const violations: JobTextViolation[] = []
  for (const field of JOB_TEXT_FIELDS) {
    const text = texts[field]
    if (text.trim() === '') violations.push({ field, rule: 'required' })
    else if (text.length > JOB_TEXT_MAX_LENGTH[field]) violations.push({ field, rule: 'tooLong' })
  }
  return violations
}

/**
 * 檢查刊登者填寫的職缺內容：文字欄位去掉頭尾空白後不可為空、不可超過字數上限，
 * 位置須在座標範圍內（緯度 ±90、經度 ±180），僱用類型與薪資的組合須符合規則。全部符合時回傳空陣列。
 * 只在寫入時檢查：讀回已保存的職缺不套用這些規則（見 ADR-0001）。
 */
export function jobDraftViolations(draft: JobDraft): JobDraftViolation[] {
  const violations: JobDraftViolation[] = jobTextViolations(draft)
  if (!isValidCoordinates(draft.location)) {
    violations.push({ field: 'location', rule: 'outOfRange' })
  }
  for (const rule of salaryRuleViolations(draft.employmentTypes, draft.salary)) {
    violations.push({ field: 'salary', rule })
  }
  return violations
}

/** 職缺是否屬於指定的僱用類型 */
export function hasEmploymentType(job: Job, type: EmploymentType): boolean {
  return job.employmentTypes.includes(type)
}
