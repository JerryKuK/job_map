import { http, HttpResponse } from 'msw/http'
import { delay } from 'msw/utils/delay'
import type { HttpResponseResolver, PathParams } from 'msw'
import type { Job } from '../../domain/job'
import { searchJobs } from '../../domain/job-search'
import { jobDraftSchema } from '../job-api-schema'
import { parseJobSearchParams } from '../job-search-params'
import { getMockApiSettings } from './config'
import { createLocalStorageJobStore, JobStoreWriteError } from './local-storage-job-store'
import { createSeedJobs } from './seed-jobs'

const notFound = () => HttpResponse.json({ message: '找不到這筆職缺' }, { status: 404 })

/** 讀取並驗證請求中的職缺內容；請求不是 JSON 時也視為驗證失敗 */
async function parseJobDraft(request: Request) {
  return jobDraftSchema.safeParse(await request.json().catch(() => undefined))
}

const invalidDraft = () => HttpResponse.json({ message: '職缺內容不正確' }, { status: 400 })

/**
 * 執行會寫入職缺的動作；存不進去（瀏覽器儲存空間已滿或被停用）時回 507，
 * 讓前端顯示失敗，而不是回報成功卻沒有保存。
 */
function respondAfterWrite(write: () => Response): Response {
  try {
    return write()
  } catch (error) {
    if (!(error instanceof JobStoreWriteError)) throw error
    return HttpResponse.json({ message: '儲存空間不足，無法保存' }, { status: 507 })
  }
}

/** 依失敗設定決定是否要讓這個請求失敗；先等設定的延遲，回傳 null 表示照常處理 */
async function simulateFailure(kind: 'read' | 'write'): Promise<Response | null> {
  const settings = getMockApiSettings()
  await delay(settings.delayMs)
  switch (kind === 'read' ? settings.read : settings.write) {
    case 'serverError':
      return HttpResponse.json({ message: '模擬的伺服器錯誤' }, { status: 500 })
    case 'offline':
      // 以網路錯誤結束請求，等同斷線
      return HttpResponse.error()
    case 'timeout':
      // 永不回應，由前端的 8 秒逾時中止請求
      await delay('infinite')
      return HttpResponse.error()
    case 'malformed':
      // 回應不符合格式的資料，讓前端的 Zod 驗證失敗
      return HttpResponse.json({ unexpected: true })
    case 'normal':
      return null
  }
}

/**
 * 包住一個請求處理器：先依失敗設定決定要不要讓這個請求失敗，照常時才交給 resolver。
 * 「讀取」設定影響 GET，「寫入」設定影響 POST／PUT／DELETE 與重設資料。
 */
function withFailureSimulation<Params extends PathParams>(
  kind: 'read' | 'write',
  resolver: HttpResponseResolver<Params>,
): HttpResponseResolver<Params> {
  return async (info) => (await simulateFailure(kind)) ?? resolver(info)
}

/** 模擬 API 使用的職缺資料，保存在瀏覽器的 localStorage（ADR 0001） */
export const jobStore = createLocalStorageJobStore(createSeedJobs)

/** 模擬 API 的請求處理器；職缺的距離篩選、排序與筆數統計都在這裡完成（ADR 0001） */
export const handlers = [
  // 健康檢查，用來確認模擬 API 已啟動
  http.get('/api/health', () => HttpResponse.json({ status: 'ok' })),

  // 查詢職缺：GET /api/jobs?lat=&lng=&radiusKm=&employmentFilter=all|fullTime|partTime
  http.get(
    '/api/jobs',
    withFailureSimulation('read', ({ request }) => {
      const query = parseJobSearchParams(new URL(request.url).searchParams)
      if (!query) return HttpResponse.json({ message: '查詢參數不正確' }, { status: 400 })
      return HttpResponse.json(searchJobs(jobStore.getAll(), query))
    }),
  ),

  // 取得單筆職缺：GET /api/jobs/:id
  http.get<{ id: string }>(
    '/api/jobs/:id',
    withFailureSimulation('read', ({ params }) => {
      const job = jobStore.findById(params.id)
      return job ? HttpResponse.json(job) : notFound()
    }),
  ),

  // 新增職缺：POST /api/jobs，識別碼與刊登時間在這裡產生，成功回 201 與新增後的職缺
  http.post(
    '/api/jobs',
    withFailureSimulation('write', async ({ request }) => {
      const draft = await parseJobDraft(request)
      if (!draft.success) return invalidDraft()
      const job: Job = {
        id: crypto.randomUUID(),
        ...draft.data,
        postedAt: new Date().toISOString(),
      }
      return respondAfterWrite(() => {
        jobStore.add(job)
        return HttpResponse.json(job, { status: 201 })
      })
    }),
  ),

  // 更新職缺：PUT /api/jobs/:id，整筆取代內容；識別碼與刊登時間沿用原本的值，成功回 200 與更新後的職缺
  http.put<{ id: string }>(
    '/api/jobs/:id',
    withFailureSimulation('write', async ({ params, request }) => {
      const existing = jobStore.findById(params.id)
      if (!existing) return notFound()
      // jobDraftSchema 會略過請求中多帶的 id、postedAt，不讓它們被改動
      const draft = await parseJobDraft(request)
      if (!draft.success) return invalidDraft()
      // 整筆取代：未勾選的僱用類型對應的薪資不會從舊資料殘留
      const job: Job = { id: existing.id, ...draft.data, postedAt: existing.postedAt }
      return respondAfterWrite(() => (jobStore.replace(job) ? HttpResponse.json(job) : notFound()))
    }),
  ),

  // 刪除職缺：DELETE /api/jobs/:id，成功回 204
  http.delete<{ id: string }>(
    '/api/jobs/:id',
    withFailureSimulation('write', ({ params }) =>
      respondAfterWrite(() => {
        if (!jobStore.remove(params.id)) return notFound()
        return new HttpResponse(null, { status: 204 })
      }),
    ),
  ),

  // 重設資料：POST /api/jobs/reset，把職缺還原成初始資料，成功回 204
  http.post(
    '/api/jobs/reset',
    withFailureSimulation('write', () =>
      respondAfterWrite(() => {
        jobStore.replaceAll(createSeedJobs())
        return new HttpResponse(null, { status: 204 })
      }),
    ),
  ),
]
