import { http, HttpResponse } from 'msw/http'
import { delay } from 'msw/utils/delay'
import { EMPLOYMENT_FILTERS, searchJobs, type EmploymentFilter } from '../../domain/job-search'
import type { Job } from '../../domain/job'
import { isValidSearchRadius } from '../../domain/search-radius'
import { jobDraftSchema } from '../job-api-schema'
import { mockApiConfig } from './config'
import type { JobStore } from './job-store'
import { createLocalStorageJobStore } from './local-storage-job-store'
import { createSeedJobs } from './seed-jobs'

/** 把查詢字串轉成數字；缺少或空字串視為無效 */
function parseNumberParam(params: URLSearchParams, name: string): number {
  const raw = params.get(name)
  return raw === null || raw.trim() === '' ? Number.NaN : Number(raw)
}

function isEmploymentFilter(value: string | null): value is EmploymentFilter {
  return EMPLOYMENT_FILTERS.includes(value as EmploymentFilter)
}

/** 建立模擬 API 的請求處理器；職缺的距離篩選、排序與筆數統計都在這裡完成（ADR 0001） */
export function createHandlers(store: JobStore) {
  return [
    // 健康檢查，用來確認模擬 API 已啟動
    http.get('/api/health', () => HttpResponse.json({ status: 'ok' })),

    // 查詢職缺：GET /api/jobs?lat=&lng=&radiusKm=&employmentType=all|fullTime|partTime
    http.get('/api/jobs', async ({ request }) => {
      await delay(mockApiConfig.delayMs)

      const params = new URL(request.url).searchParams
      const lat = parseNumberParam(params, 'lat')
      const lng = parseNumberParam(params, 'lng')
      const radiusKm = parseNumberParam(params, 'radiusKm')
      const employmentFilter = params.get('employmentType')

      const isValid =
        Math.abs(lat) <= 90 &&
        Math.abs(lng) <= 180 &&
        isValidSearchRadius(radiusKm) &&
        isEmploymentFilter(employmentFilter)
      if (!isValid) {
        return HttpResponse.json({ message: '查詢參數不正確' }, { status: 400 })
      }

      return HttpResponse.json(
        searchJobs(store.getAll(), { center: { lat, lng }, radiusKm, employmentFilter }),
      )
    }),

    // 取得單筆職缺：GET /api/jobs/:id
    http.get<{ id: string }>('/api/jobs/:id', async ({ params }) => {
      await delay(mockApiConfig.delayMs)

      const job = store.findById(params.id)
      if (!job) {
        return HttpResponse.json({ message: '找不到這筆職缺' }, { status: 404 })
      }
      return HttpResponse.json(job)
    }),

    // 新增職缺：POST /api/jobs，識別碼與刊登時間在這裡產生，成功回 201 與新增後的職缺
    http.post('/api/jobs', async ({ request }) => {
      await delay(mockApiConfig.delayMs)

      const draft = jobDraftSchema.safeParse(await request.json().catch(() => undefined))
      if (!draft.success) {
        return HttpResponse.json({ message: '職缺內容不正確' }, { status: 400 })
      }
      const job: Job = {
        id: crypto.randomUUID(),
        ...draft.data,
        postedAt: new Date().toISOString(),
      }
      store.add(job)
      return HttpResponse.json(job, { status: 201 })
    }),

    // 刪除職缺：DELETE /api/jobs/:id，成功回 204
    http.delete<{ id: string }>('/api/jobs/:id', async ({ params }) => {
      await delay(mockApiConfig.delayMs)

      if (!store.remove(params.id)) {
        return HttpResponse.json({ message: '找不到這筆職缺' }, { status: 404 })
      }
      return new HttpResponse(null, { status: 204 })
    }),

    // 重設資料：POST /api/jobs/reset，把職缺還原成初始資料，成功回 204
    http.post('/api/jobs/reset', async () => {
      await delay(mockApiConfig.delayMs)

      store.replaceAll(createSeedJobs())
      return new HttpResponse(null, { status: 204 })
    }),
  ]
}

/** 模擬 API 使用的職缺資料，保存在瀏覽器的 localStorage（ADR 0001） */
export const jobStore = createLocalStorageJobStore(createSeedJobs)

export const handlers = createHandlers(jobStore)
