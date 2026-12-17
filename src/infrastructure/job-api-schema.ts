// 職缺 API 回應的 Zod schema
import * as z from 'zod'

const coordinatesSchema = z.object({ lat: z.number(), lng: z.number() })

const salaryRangeSchema = z
  .object({ min: z.int().positive(), max: z.int().positive() })
  .refine((range) => range.min <= range.max)

const employmentTypeSchema = z.enum(['fullTime', 'partTime'])

export const jobSchema = z.object({
  id: z.string().min(1),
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
  postedAt: z.iso.datetime(),
})

const countSchema = z.int().nonnegative()

/** GET /api/jobs 的回應 */
export const jobSearchResponseSchema = z.object({
  jobs: z.array(z.object({ job: jobSchema, distanceKm: z.number().nonnegative() })),
  counts: z.object({ all: countSchema, fullTime: countSchema, partTime: countSchema }),
})

export type JobSearchResponse = z.infer<typeof jobSearchResponseSchema>
