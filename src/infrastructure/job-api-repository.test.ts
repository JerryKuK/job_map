import { http, HttpResponse } from 'msw/http'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_LOCATION } from '../domain/coordinates'
import { makeJob, northOfDefaultLocation } from '../test/job-fixtures'
import { createHttpClient } from './http-client'
import { createApiJobRepository } from './job-api-repository'
import { jobStore } from './mock-api/handlers'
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
    ).rejects.toMatchObject({ response: { status: 400 } })
  })

  it('回應格式不符時以 Zod 驗證失敗', async () => {
    server.use(http.get('/api/jobs', () => HttpResponse.json({ unexpected: true })))

    await expect(
      repository.search({ center: DEFAULT_LOCATION, radiusKm: 5, employmentFilter: 'all' }),
    ).rejects.toThrow(/格式/)
  })
})
