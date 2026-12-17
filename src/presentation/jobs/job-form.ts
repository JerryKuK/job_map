// 職缺表單（新增、編輯共用）的欄位值與 Zod 驗證；職缺內容的規則一律由 domain 提供
import * as z from 'zod'
import type { Coordinates } from '../../domain/coordinates'
import {
  isValidSalaryAmount,
  JOB_TEXT_MAX_LENGTH,
  jobDraftViolations,
  SALARY_KIND_OF,
  salaryRangeViolation,
  type EmploymentType,
  type JobDraft,
  type JobTextField,
  type Salary,
  type SalaryKind,
  type SalaryRange,
} from '../../domain/job'
import { SALARY_KIND_LABELS } from '../employment-type-display'

/** 表單欄位的原始值：薪資保留輸入框的文字，送出時才轉成數字 */
export interface JobFormValues {
  readonly title: string
  readonly companyName: string
  readonly fullTime: boolean
  readonly partTime: boolean
  readonly monthlyMin: string
  readonly monthlyMax: string
  readonly hourlyMin: string
  readonly hourlyMax: string
  /** 從地址建議選取的地址；在地址框打字但還沒選取時為空字串 */
  readonly address: string
  /** 圖釘位置：選取地址時帶入，可再拖動圖釘微調 */
  readonly location: Coordinates | null
  readonly description: string
}

/** 會顯示錯誤的欄位；僱用類型的錯誤顯示在整組勾選框 */
export type JobFormField = keyof JobFormValues | 'employmentTypes'

export type JobFormErrors = Partial<Record<JobFormField, string>>

export const EMPTY_JOB_FORM_VALUES: JobFormValues = {
  title: '',
  companyName: '',
  fullTime: false,
  partTime: false,
  monthlyMin: '',
  monthlyMax: '',
  hourlyMin: '',
  hourlyMax: '',
  address: '',
  location: null,
  description: '',
}

/** 以既有職缺帶入表單（編輯時使用） */
export function jobFormValuesFrom(job: JobDraft): JobFormValues {
  const amount = (value: number | undefined) => (value === undefined ? '' : String(value))
  return {
    title: job.title,
    companyName: job.companyName,
    fullTime: job.employmentTypes.includes('fullTime'),
    partTime: job.employmentTypes.includes('partTime'),
    monthlyMin: amount(job.salary.monthly?.min),
    monthlyMax: amount(job.salary.monthly?.max),
    hourlyMin: amount(job.salary.hourly?.min),
    hourlyMax: amount(job.salary.hourly?.max),
    address: job.address,
    location: job.location,
    description: job.description,
  }
}

/** 空字串不是數字；其餘交給 Number（無法轉換時為 NaN，會被 domain 判為非正整數） */
const toAmount = (text: string) => Number(text.trim())

function employmentTypesOf(values: Pick<JobFormValues, 'fullTime' | 'partTime'>) {
  const types: EmploymentType[] = []
  if (values.fullTime) types.push('fullTime')
  if (values.partTime) types.push('partTime')
  return types
}

type SalaryField = 'monthlyMin' | 'monthlyMax' | 'hourlyMin' | 'hourlyMax'

/** 每種薪資對應的最低、最高兩格欄位 */
export const SALARY_FIELDS: Record<SalaryKind, { min: SalaryField; max: SalaryField }> = {
  monthly: { min: 'monthlyMin', max: 'monthlyMax' },
  hourly: { min: 'hourlyMin', max: 'hourlyMax' },
}

function salaryRangeOf(values: JobFormValues, kind: SalaryKind): SalaryRange {
  const fields = SALARY_FIELDS[kind]
  return { min: toAmount(values[fields.min]), max: toAmount(values[fields.max]) }
}

const JOB_TEXT_LABELS: Record<JobTextField, string> = {
  title: '職稱',
  companyName: '公司名稱',
  address: '地址',
  description: '描述',
}

const REQUIRED_MESSAGES: Record<JobTextField, string> = {
  title: '請填寫職稱',
  companyName: '請填寫公司名稱',
  address: '請輸入地址並從建議中選取',
  description: '請填寫描述',
}

/** 表單送出時存進職缺的文字：去掉頭尾空白 */
const textOf = (values: JobFormValues, field: JobTextField) => values[field].trim()

/** 依勾選的僱用類型取出要送出的薪資；未勾選的那組不保留 */
const salaryOf = (values: JobFormValues): Salary =>
  Object.fromEntries(
    employmentTypesOf(values).map((type) => [
      SALARY_KIND_OF[type],
      salaryRangeOf(values, SALARY_KIND_OF[type]),
    ]),
  )

const jobFormSchema = z
  .object({
    title: z.string(),
    companyName: z.string(),
    fullTime: z.boolean(),
    partTime: z.boolean(),
    monthlyMin: z.string(),
    monthlyMax: z.string(),
    hourlyMin: z.string(),
    hourlyMax: z.string(),
    address: z.string(),
    location: z.object({ lat: z.number(), lng: z.number() }).nullable(),
    description: z.string(),
  })
  // 欄位都是字串與布林，不會有型別錯誤，所以這裡的檢查一定會執行
  .superRefine((values, ctx) => {
    const fail = (field: JobFormField, message: string) =>
      ctx.addIssue({ code: 'custom', message, path: [field] })

    // 文字欄位與僱用類型照 domain 的職缺內容規則；薪資另外逐格檢查，才能指出是哪一格
    const violations = jobDraftViolations({
      title: textOf(values, 'title'),
      companyName: textOf(values, 'companyName'),
      employmentTypes: employmentTypesOf(values),
      salary: salaryOf(values),
      address: textOf(values, 'address'),
      // 職缺內容規則不檢查座標；還沒選地址的情形在下方另外提示
      location: values.location ?? { lat: 0, lng: 0 },
      description: textOf(values, 'description'),
    })
    for (const { field, rule } of violations) {
      if (field !== 'salary') {
        const max = JOB_TEXT_MAX_LENGTH[field]
        fail(
          field,
          rule === 'required'
            ? REQUIRED_MESSAGES[field]
            : `${JOB_TEXT_LABELS[field]}最多 ${max} 個字`,
        )
      } else if (rule === 'noEmploymentType') {
        fail('employmentTypes', '請至少勾選一種僱用類型')
      }
    }

    // 只檢查已勾選的僱用類型對應的薪資；未勾選的那組不會送出
    for (const kind of employmentTypesOf(values).map((type) => SALARY_KIND_OF[type])) {
      const label = SALARY_KIND_LABELS[kind]
      const fields = SALARY_FIELDS[kind]
      const range = salaryRangeOf(values, kind)
      let amountsValid = true
      for (const end of ['min', 'max'] as const) {
        const text = values[fields[end]]
        const endLabel = end === 'min' ? '最低' : '最高'
        if (text.trim() === '') {
          fail(fields[end], `請填寫${endLabel}${label}`)
          amountsValid = false
        } else if (!isValidSalaryAmount(range[end])) {
          fail(fields[end], `${label}須為新台幣正整數`)
          amountsValid = false
        }
      }
      if (amountsValid && salaryRangeViolation(range) === 'minAboveMax') {
        fail(fields.max, `最低${label}不可高於最高${label}`)
      }
    }

    if (textOf(values, 'address') !== '' && values.location === null) {
      fail('address', '請輸入地址並從建議中選取')
    }
  })
  .transform((values): JobDraft => ({
    title: textOf(values, 'title'),
    companyName: textOf(values, 'companyName'),
    employmentTypes: employmentTypesOf(values),
    salary: salaryOf(values),
    address: textOf(values, 'address'),
    // superRefine 已確認選取過地址，此時一定有座標
    location: values.location as Coordinates,
    description: textOf(values, 'description'),
  }))

export type JobFormValidation =
  | { readonly success: true; readonly draft: JobDraft }
  | { readonly success: false; readonly errors: JobFormErrors }

/** 驗證表單；通過時回傳要送給 API 的職缺內容，否則回傳各欄位的第一個錯誤 */
export function validateJobForm(values: JobFormValues): JobFormValidation {
  const result = jobFormSchema.safeParse(values)
  if (result.success) return { success: true, draft: result.data }
  const errors: JobFormErrors = {}
  for (const issue of result.error.issues) {
    const field = issue.path[0] as JobFormField
    errors[field] ??= issue.message
  }
  return { success: false, errors }
}
