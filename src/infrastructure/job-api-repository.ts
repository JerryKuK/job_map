// 以 Axios 呼叫職缺 API、以 Zod 驗證回應的 JobRepository 實作
import type { AxiosInstance } from 'axios'
import { MalformedResponseError } from '../application/errors'
import type { JobRepository } from '../application/job-repository'
import { jobSearchResponseSchema } from './job-api-schema'

export function createApiJobRepository(http: AxiosInstance): JobRepository {
  return {
    async search(query, options) {
      const response = await http.get<unknown>('/jobs', {
        params: {
          lat: query.center.lat,
          lng: query.center.lng,
          radiusKm: query.radiusKm,
          employmentType: query.employmentFilter,
        },
        signal: options?.signal,
      })
      const parsed = jobSearchResponseSchema.safeParse(response.data)
      if (!parsed.success) {
        throw new MalformedResponseError({ cause: parsed.error })
      }
      return parsed.data
    },
  }
}
