import { http, HttpResponse } from 'msw/http'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_LOCATION } from '../domain/coordinates'
import type { JobDraft } from '../domain/job'
import { makeJob, northOfDefaultLocation } from '../test/job-fixtures'
import { createHttpClient } from './http-client'
import { createApiJobRepository } from './job-api-repository'
import { jobStore } from './mock-api/handlers'
import { createLocalStorageJobStore } from './mock-api/local-storage-job-store'
import { server } from './mock-api/node'

// 經過 MSW 模擬 API：Axios 與 Zod 都跑真的
const repository = createApiJobRepository(createHttpClient())

describe('經由模擬 API 查詢職缺', () => {
  beforeEach(() => {
    jobStore.replaceAll([
      makeJob({ id: 'ft-3km', location: northOfDefaultLocation(3), employmentTypes: ['fullTime'] }),
      makeJob({ id: 'pt-1km', location: northOfDefaultLocation(1), employmentTypes: ['partTime'] }),
      makeJob({
        id: 'both-2km',
        location: northOfDefaultLocation(2),
        employmentTypes: ['fullTime', 'partTime'],
      }),
      makeJob({ id: 'pt-8km', location: northOfDefaultLocation(8), employmentTypes: ['partTime'] }),
    ])
  })

  it('回傳搜尋範圍內的職缺與各自的距離，依距離由近到遠排序', async () => {
    const result = await repository.search({
      center: DEFAULT_LOCATION,
      radiusKm: 5,
      employmentFilter: 'all',
    })

    expect(result.jobs.map((item) => item.job.id)).toEqual(['pt-1km', 'both-2km', 'ft-3km'])
    expect(result.jobs.map((item) => item.distanceKm)).toEqual([
      expect.closeTo(1, 6),
      expect.closeTo(2, 6),
      expect.closeTo(3, 6),
    ])
  })

  it('依僱用類型篩選，並回傳全部、正職、打工三個分頁的筆數', async () => {
    const result = await repository.search({
      center: DEFAULT_LOCATION,
      radiusKm: 5,
      employmentFilter: 'partTime',
    })

    expect(result.jobs.map((item) => item.job.id)).toEqual(['pt-1km', 'both-2km'])
    expect(result.counts).toEqual({ all: 3, fullTime: 2, partTime: 2 })
  })

  it('搜尋範圍放大後包含較遠的職缺', async () => {
    const result = await repository.search({
      center: DEFAULT_LOCATION,
      radiusKm: 10,
      employmentFilter: 'all',
    })

    expect(result.jobs.map((item) => item.job.id)).toEqual([
      'pt-1km',
      'both-2km',
      'ft-3km',
      'pt-8km',
    ])
  })

  it('職缺的完整內容會原樣傳回', async () => {
    const result = await repository.search({
      center: DEFAULT_LOCATION,
      radiusKm: 5,
      employmentFilter: 'all',
    })

    expect(result.jobs[0].job).toEqual(
      makeJob({ id: 'pt-1km', location: northOfDefaultLocation(1), employmentTypes: ['partTime'] }),
    )
  })

  it('搜尋範圍不是 1 到 30 的整數時，模擬 API 拒絕請求', async () => {
    await expect(
      repository.search({ center: DEFAULT_LOCATION, radiusKm: 31, employmentFilter: 'all' }),
    ).rejects.toMatchObject({ cause: { response: { status: 400 } } })
  })

  it('回應格式不符時以 Zod 驗證失敗', async () => {
    server.use(http.get('/api/jobs', () => HttpResponse.json({ unexpected: true })))

    await expect(
      repository.search({ center: DEFAULT_LOCATION, radiusKm: 5, employmentFilter: 'all' }),
    ).rejects.toThrow(/格式/)
  })
})

describe('經由模擬 API 新增職缺', () => {
  const draft: JobDraft = {
    title: '咖啡師',
    companyName: '晨光咖啡',
    employmentTypes: ['partTime'],
    salary: { hourly: { min: 190, max: 230 } },
    address: '台北市中正區北平西路 3 號',
    location: northOfDefaultLocation(1),
    description: '負責沖煮咖啡',
  }

  beforeEach(() => jobStore.replaceAll([]))

  it('識別碼與刊登時間由 API 產生，回傳新增後的職缺', async () => {
    const before = Date.now()

    const created = await repository.create(draft)

    expect(created).toMatchObject(draft)
    expect(created.id).not.toBe('')
    expect(Date.parse(created.postedAt)).toBeGreaterThanOrEqual(before - 1000)
    expect(Date.parse(created.postedAt)).toBeLessThanOrEqual(Date.now() + 1000)
  })

  it('每次新增的識別碼都不同', async () => {
    const first = await repository.create(draft)
    const second = await repository.create(draft)

    expect(first.id).not.toBe(second.id)
  })

  it('新增後查得到這筆職缺', async () => {
    const created = await repository.create(draft)

    await expect(repository.getById(created.id)).resolves.toEqual(created)
    const result = await repository.search({
      center: DEFAULT_LOCATION,
      radiusKm: 5,
      employmentFilter: 'all',
    })
    expect(result.jobs.map((item) => item.job.id)).toEqual([created.id])
  })

  it('新增的職缺寫入 localStorage，重新整理後仍在', async () => {
    const created = await repository.create(draft)

    const reloadedStore = createLocalStorageJobStore(() => [])
    expect(reloadedStore.findById(created.id)).toEqual(created)
  })

  it('僱用類型與薪資不符規則時，模擬 API 拒絕新增', async () => {
    await expect(
      repository.create({ ...draft, employmentTypes: ['fullTime'] }),
    ).rejects.toMatchObject({ cause: { response: { status: 400 } } })
  })
})

describe('職缺回應中僱用類型與薪資的規則', () => {
  const valid = makeJob({ id: 'x', location: DEFAULT_LOCATION, employmentTypes: ['fullTime'] })

  function givenJobResponse(body: object) {
    server.use(http.get('/api/jobs/x', () => HttpResponse.json(body)))
  }

  it('符合規則的職缺可以通過驗證', async () => {
    givenJobResponse(valid)

    await expect(repository.getById('x')).resolves.toEqual(valid)
  })

  it.each([
    ['包含正職卻沒有月薪', { employmentTypes: ['fullTime'], salary: {} }],
    [
      '包含打工卻沒有時薪',
      { employmentTypes: ['partTime'], salary: { monthly: { min: 1, max: 2 } } },
    ],
    [
      '不包含打工卻有時薪',
      {
        employmentTypes: ['fullTime'],
        salary: { monthly: { min: 1, max: 2 }, hourly: { min: 1, max: 2 } },
      },
    ],
    ['沒有任何僱用類型', { employmentTypes: [], salary: {} }],
    ['最低高於最高', { salary: { monthly: { min: 50000, max: 40000 } } }],
  ])('%s時視為格式錯誤', async (_, overrides) => {
    givenJobResponse({ ...valid, ...overrides })

    await expect(repository.getById('x')).rejects.toThrow(/格式/)
  })
})
