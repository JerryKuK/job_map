// 職缺 API 的 Zod schema：回應的職缺、新增與更新的請求內容
import * as z from 'zod'
import { jobDraftViolations, salaryRuleViolations, type JobDraft } from '../domain/job'

// 座標範圍（緯度 ±90、經度 ±180）由 domain 的規則在寫入時檢查，不放進讀回用的 jobSchema（見 ADR-0001）
const coordinatesSchema = z.object({ lat: z.number(), lng: z.number() })

// 正整數與最低不高於最高由 domain 的規則檢查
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
 * 新增、更新職缺的請求內容（識別碼與刊登時間由 API 產生），須符合 domain 的職缺內容規則。
 * 必填、字數上限與座標範圍只在寫入時檢查，不放進 jobSchema：否則已保存的職缺只要有一筆不符，
 * 整份資料就會被判為格式不符而還原成初始職缺。
 */
export const jobDraftSchema = z.object(jobDraftShape).superRefine((value, ctx) => {
  for (const violation of jobDraftViolations(value)) {
    ctx.addIssue({ code: 'custom', message: violation.rule, path: [violation.field] })
  }
})

export const jobSchema = z
  .object({ id: z.string().min(1), ...jobDraftShape, postedAt: z.iso.datetime() })
  .superRefine(checkSalaryRules)

const countSchema = z.int().nonnegative()

/** GET /api/jobs 的回應 */
export const jobSearchResponseSchema = z.object({
  jobs: z.array(z.object({ job: jobSchema, distanceKm: z.number().nonnegative() })),
  counts: z.object({ all: countSchema, fullTime: countSchema, partTime: countSchema }),
})
