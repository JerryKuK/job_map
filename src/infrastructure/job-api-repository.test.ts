import { http, HttpResponse } from 'msw/http'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { JobNotFoundError } from '../application/errors'
import { DEFAULT_LOCATION } from '../domain/coordinates'
import type { JobDraft } from '../domain/job'
import { givenStorageFull } from '../test/browser-storage'
import { makeJob, northOfDefaultLocation } from '../test/job-fixtures'
import { givenMockJobs, mockApiJob, mockApiJobs } from '../test/mock-api'
import { createHttpClient } from './http-client'
import { createApiJobRepository } from './job-api-repository'
import { createLocalStorageJobStore } from './mock-api/local-storage-job-store'
import { server } from './mock-api/node'

// 經過 MSW 模擬 API：Axios 與 Zod 都跑真的
const repository = createApiJobRepository(createHttpClient())

describe('經由模擬 API 查詢職缺', () => {
  beforeEach(() => {
    givenMockJobs([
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

  beforeEach(() => givenMockJobs([]))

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

  it.each([
    ['職稱', 'title'],
    ['公司名稱', 'companyName'],
    ['地址', 'address'],
    ['描述', 'description'],
  ] as const)('%s只有空白時，模擬 API 拒絕新增', async (_label, field) => {
    await expect(repository.create({ ...draft, [field]: '   ' })).rejects.toMatchObject({
      cause: { response: { status: 400 } },
    })
    expect(mockApiJobs()).toEqual([])
  })

  it.each([
    ['緯度超過 90', { lat: 90.1, lng: 121.5 }],
    ['緯度低於 -90', { lat: -90.1, lng: 121.5 }],
    ['經度超過 180', { lat: 25, lng: 180.1 }],
    ['經度低於 -180', { lat: 25, lng: -180.1 }],
  ])('位置的%s時，模擬 API 拒絕新增', async (_label, location) => {
    await expect(repository.create({ ...draft, location })).rejects.toMatchObject({
      cause: { response: { status: 400 } },
    })
    expect(mockApiJobs()).toEqual([])
  })

  it('位置剛好在座標範圍的邊界時，模擬 API 接受新增', async () => {
    const location = { lat: -90, lng: 180 }
    await expect(repository.create({ ...draft, location })).resolves.toMatchObject({ location })
  })

  it('僱用類型與薪資不符規則時，模擬 API 拒絕新增', async () => {
    await expect(
      repository.create({ ...draft, employmentTypes: ['fullTime'] }),
    ).rejects.toMatchObject({ cause: { response: { status: 400 } } })
  })

  it.each([
    ['職稱', 'title', 100],
    ['公司名稱', 'companyName', 100],
    ['地址', 'address', 200],
    ['描述', 'description', 5000],
  ] as const)(
    '%s超過字數上限時，模擬 API 拒絕新增；剛好等於上限則接受',
    async (_, field, limit) => {
      await expect(
        repository.create({ ...draft, [field]: '字'.repeat(limit + 1) }),
      ).rejects.toMatchObject({ cause: { response: { status: 400 } } })
      expect(mockApiJobs()).toEqual([])

      await expect(
        repository.create({ ...draft, [field]: '字'.repeat(limit) }),
      ).resolves.toMatchObject({ [field]: '字'.repeat(limit) })
    },
  )
})

describe('經由模擬 API 更新職缺', () => {
  const original = makeJob({
    id: 'job-1',
    title: '店員',
    location: northOfDefaultLocation(1),
    employmentTypes: ['fullTime', 'partTime'],
    postedAt: '2026-12-01T01:00:00.000Z',
  })
  const draft: JobDraft = {
    title: '資深店員',
    companyName: '晨光咖啡',
    employmentTypes: ['fullTime'],
    salary: { monthly: { min: 36000, max: 42000 } },
    address: '台北市中正區忠孝西路一段 49 號',
    location: northOfDefaultLocation(2),
    description: '負責門市營運',
  }

  beforeEach(() => givenMockJobs([original]))

  it('以新內容取代原本的職缺，識別碼與刊登時間不變', async () => {
    const updated = await repository.update('job-1', draft)

    expect(updated).toEqual({ id: 'job-1', ...draft, postedAt: '2026-12-01T01:00:00.000Z' })
    await expect(repository.getById('job-1')).resolves.toEqual(updated)
  })

  it('取消打工後，時薪區間從回應與 localStorage 中移除', async () => {
    const updated = await repository.update('job-1', draft)

    expect(updated.salary).toEqual({ monthly: { min: 36000, max: 42000 } })
    expect(updated.salary).not.toHaveProperty('hourly')
    const reloaded = createLocalStorageJobStore(() => []).findById('job-1')
    expect(reloaded).toEqual(updated)
    expect(reloaded?.salary).not.toHaveProperty('hourly')
  })

  it('請求中夾帶的識別碼與刊登時間不會改動原本的值', async () => {
    const response = await fetch(new URL('/api/jobs/job-1', location.origin), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...draft, id: 'hijacked', postedAt: '2030-01-01T00:00:00.000Z' }),
    })

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      id: 'job-1',
      postedAt: '2026-12-01T01:00:00.000Z',
    })
    expect(
      createLocalStorageJobStore(() => [])
        .getAll()
        .map((job) => job.id),
    ).toEqual(['job-1'])
  })

  it('更新不存在的職缺時拋出 JobNotFoundError，且不新增資料', async () => {
    await expect(repository.update('missing', draft)).rejects.toBeInstanceOf(JobNotFoundError)
    expect(mockApiJobs()).toEqual([original])
  })

  it('僱用類型與薪資不符規則時，模擬 API 拒絕更新且原資料不變', async () => {
    await expect(
      repository.update('job-1', { ...draft, employmentTypes: ['partTime'] }),
    ).rejects.toMatchObject({ cause: { response: { status: 400 } } })
    expect(mockApiJob('job-1')).toEqual(original)
  })

  it('位置超出座標範圍時，模擬 API 拒絕更新且原資料不變', async () => {
    await expect(
      repository.update('job-1', { ...draft, location: { lat: 9999, lng: 121.5 } }),
    ).rejects.toMatchObject({ cause: { response: { status: 400 } } })
    expect(mockApiJob('job-1')).toEqual(original)
  })

  it('職稱超過字數上限時，模擬 API 拒絕更新且原資料不變', async () => {
    await expect(
      repository.update('job-1', { ...draft, title: '字'.repeat(101) }),
    ).rejects.toMatchObject({ cause: { response: { status: 400 } } })
    expect(mockApiJob('job-1')).toEqual(original)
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

describe('瀏覽器儲存空間已滿而存不進去時', () => {
  const original = makeJob({ id: 'job-1', title: '店員', location: northOfDefaultLocation(1) })
  const insufficientStorage = { cause: { response: { status: 507 } } }

  let restoreStorage: () => void

  beforeEach(() => {
    givenMockJobs([original])
    restoreStorage = givenStorageFull()
  })

  afterEach(() => restoreStorage())

  it('更新、刪除、重設資料都回報失敗，原本的職缺不變', async () => {
    await expect(
      repository.update('job-1', { ...original, title: '資深店員' }),
    ).rejects.toMatchObject(insufficientStorage)
    await expect(repository.delete('job-1')).rejects.toMatchObject(insufficientStorage)
    await expect(repository.resetAll()).rejects.toMatchObject(insufficientStorage)

    expect(mockApiJobs()).toEqual([original])
  })

  it('讀取不受影響', async () => {
    await expect(repository.getById('job-1')).resolves.toEqual(original)
  })

  it('還沒有保存過職缺時，查詢照樣回傳初始職缺，即使寫不回儲存空間', async () => {
    localStorage.clear()

    const result = await repository.search({
      center: DEFAULT_LOCATION,
      radiusKm: 30,
      employmentFilter: 'all',
    })

    expect(result.counts.all).toBeGreaterThan(0)
    expect(localStorage.getItem('jobmap.jobs')).toBeNull()
  })
})
