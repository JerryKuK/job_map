// 以 Axios 呼叫職缺 API、以 Zod 驗證回應的 JobRepository 實作
import { isAxiosError, type AxiosInstance } from 'axios'
import type * as z from 'zod'
import { JobNotFoundError, MalformedResponseError } from '../application/errors'
import type { JobRepository } from '../application/job-repository'
import { jobSchema, jobSearchResponseSchema } from './job-api-schema'

function parseResponse<T>(schema: z.ZodType<T>, data: unknown): T {
  const parsed = schema.safeParse(data)
  if (!parsed.success) {
    throw new MalformedResponseError({ cause: parsed.error })
  }
  return parsed.data
}

/** 404 轉成 JobNotFoundError，其餘錯誤原樣拋出 */
function rethrowNotFound(error: unknown): never {
  if (isAxiosError(error) && error.response?.status === 404) {
    throw new JobNotFoundError({ cause: error })
  }
  throw error
}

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
      return parseResponse(jobSearchResponseSchema, response.data)
    },

    async getById(id, options) {
      const response = await http
        .get<unknown>(`/jobs/${encodeURIComponent(id)}`, { signal: options?.signal })
        .catch(rethrowNotFound)
      return parseResponse(jobSchema, response.data)
    },

    async create(draft) {
      const response = await http.post<unknown>('/jobs', draft)
      return parseResponse(jobSchema, response.data)
    },

    async update(id, draft) {
      const response = await http
        .put<unknown>(`/jobs/${encodeURIComponent(id)}`, draft)
        .catch(rethrowNotFound)
      return parseResponse(jobSchema, response.data)
    },

    async delete(id) {
      await http.delete(`/jobs/${encodeURIComponent(id)}`).catch(rethrowNotFound)
    },

    async resetAll() {
      await http.post('/jobs/reset')
    },
  }
}
