import { http, HttpResponse } from 'msw/http'
import { delay } from 'msw/utils/delay'
import { EMPLOYMENT_FILTERS, searchJobs, type EmploymentFilter } from '../../domain/job-search'
import { isValidSearchRadius } from '../../domain/search-radius'
import { mockApiConfig } from './config'
import { createInMemoryJobStore, type JobStore } from './job-store'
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
  ]
}

/** 模擬 API 目前使用的職缺資料（先放記憶體，工單 12 改存 localStorage） */
export const jobStore = createInMemoryJobStore(createSeedJobs())

export const handlers = createHandlers(jobStore)
