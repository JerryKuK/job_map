// 職缺 API 回應的 Zod schema
import * as z from 'zod'
import { JOB_TEXT_MAX_LENGTH, salaryRuleViolations, type JobDraft } from '../domain/job'

const coordinatesSchema = z.object({ lat: z.number(), lng: z.number() })

// 正整數與最低不高於最高由 domain 的規則檢查（checkSalaryRules）
const salaryRangeSchema = z.object({ min: z.number(), max: z.number() })

const employmentTypeSchema = z.enum(['fullTime', 'partTime'])

const jobDraftShape = {
  title: z.string(),
  companyName: z.string(),
  employmentTypes: z.array(employmentTypeSchema).min(1),
  salary: z.object({
    monthly: salaryRangeSchema.optional(),
    hourly: salaryRangeSchema.optional(),
  }),
  address: z.string(),
  location: coordinatesSchema,
  description: z.string(),
}

/** 僱用類型與薪資的組合須符合 domain 的規則（有正職才有月薪、有打工才有時薪、至少一種） */
function checkSalaryRules(
  value: Pick<JobDraft, 'employmentTypes' | 'salary'>,
  ctx: z.RefinementCtx,
) {
  for (const violation of salaryRuleViolations(value.employmentTypes, value.salary)) {
    ctx.addIssue({ code: 'custom', message: violation, path: ['salary'] })
  }
}

/**
 * 新增、更新職缺的請求內容（識別碼與刊登時間由 API 產生）。
 * 字數上限只在寫入時檢查，不放進 jobSchema：否則已保存的職缺只要有一筆超過上限，
 * 整份資料就會被判為格式不符而還原成初始職缺。
 */
export const jobDraftSchema = z
  .object({
    ...jobDraftShape,
    title: z.string().max(JOB_TEXT_MAX_LENGTH.title),
    companyName: z.string().max(JOB_TEXT_MAX_LENGTH.companyName),
    address: z.string().max(JOB_TEXT_MAX_LENGTH.address),
    description: z.string().max(JOB_TEXT_MAX_LENGTH.description),
  })
  .superRefine(checkSalaryRules)

export const jobSchema = z
  .object({ id: z.string().min(1), ...jobDraftShape, postedAt: z.iso.datetime() })
  .superRefine(checkSalaryRules)

const countSchema = z.int().nonnegative()

/** GET /api/jobs 的回應 */
export const jobSearchResponseSchema = z.object({
  jobs: z.array(z.object({ job: jobSchema, distanceKm: z.number().nonnegative() })),
  counts: z.object({ all: countSchema, fullTime: countSchema, partTime: countSchema }),
})
