// 以 Axios 呼叫職缺 API、以 Zod 驗證回應的 JobRepository 實作
import { isAxiosError, type AxiosInstance } from 'axios'
import type * as z from 'zod'
import { JobNotFoundError, MalformedResponseError, RequestFailedError } from '../application/errors'
import type { JobRepository } from '../application/job-repository'
import { jobSchema, jobSearchResponseSchema } from './job-api-schema'

function parseResponse<T>(schema: z.ZodType<T>, data: unknown): T {
  const parsed = schema.safeParse(data)
  if (!parsed.success) {
    throw new MalformedResponseError({ cause: parsed.error })
  }
  return parsed.data
}

/**
 * 把 Axios 的錯誤歸類成應用層錯誤後拋出。判斷順序：逾時 → 有回應（404 為找不到職缺，其餘為伺服器錯誤）→ 斷線。
 * 不能只看 ERR_NETWORK 判斷斷線（部分 adapter 不設代碼），所以「沒有回應」一律視為斷線。
 * 主動取消（例如查詢條件改變）不是失敗，原樣拋出交給 TanStack Query 處理。
 */
function rethrowAsRequestError(error: unknown): never {
  if (!isAxiosError(error) || error.code === 'ERR_CANCELED') throw error
  if (error.code === 'ETIMEDOUT' || error.code === 'ECONNABORTED') {
    throw new RequestFailedError('timeout', { cause: error })
  }
  if (error.response) {
    if (error.response.status === 404) throw new JobNotFoundError({ cause: error })
    throw new RequestFailedError('serverError', { cause: error })
  }
  throw new RequestFailedError('offline', { cause: error })
}

export function createApiJobRepository(http: AxiosInstance): JobRepository {
  return {
    async search(query, options) {
      const response = await http
        .get<unknown>('/jobs', {
          params: {
            lat: query.center.lat,
            lng: query.center.lng,
            radiusKm: query.radiusKm,
            employmentFilter: query.employmentFilter,
          },
          signal: options?.signal,
        })
        .catch(rethrowAsRequestError)
      return parseResponse(jobSearchResponseSchema, response.data)
    },

    async getById(id, options) {
      const response = await http
        .get<unknown>(`/jobs/${encodeURIComponent(id)}`, { signal: options?.signal })
        .catch(rethrowAsRequestError)
      return parseResponse(jobSchema, response.data)
    },

    async create(draft) {
      const response = await http.post<unknown>('/jobs', draft).catch(rethrowAsRequestError)
      return parseResponse(jobSchema, response.data)
    },

    async update(id, draft) {
      const response = await http
        .put<unknown>(`/jobs/${encodeURIComponent(id)}`, draft)
        .catch(rethrowAsRequestError)
      return parseResponse(jobSchema, response.data)
    },

    async delete(id) {
      await http.delete(`/jobs/${encodeURIComponent(id)}`).catch(rethrowAsRequestError)
    },

    async resetAll() {
      await http.post('/jobs/reset').catch(rethrowAsRequestError)
    },
  }
}
