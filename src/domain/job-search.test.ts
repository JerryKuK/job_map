import { describe, expect, it } from 'vitest'
import { DEFAULT_LOCATION, type Coordinates } from './coordinates'
import type { EmploymentType, Job } from './job'
import { isWithinSearchArea, searchJobs } from './job-search'

const center: Coordinates = { lat: 0, lng: 0 }

/** 赤道上往東 km 公里的座標（地球半徑 6371 公里） */
const eastOf = (km: number): Coordinates => ({ lat: 0, lng: (km / 6371) * (180 / Math.PI) })

function makeJob(id: string, location: Coordinates, types: EmploymentType[] = ['fullTime']): Job {
  return {
    id,
    title: `職稱 ${id}`,
    companyName: `公司 ${id}`,
    employmentTypes: types,
    salary: {
      monthly: types.includes('fullTime') ? { min: 30000, max: 40000 } : undefined,
      hourly: types.includes('partTime') ? { min: 190, max: 220 } : undefined,
    },
    address: '某處',
    location,
    description: '描述',
    postedAt: '2026-12-01T00:00:00.000Z',
  }
}

describe('搜尋職缺', () => {
  it('只回傳搜尋範圍內的職缺，並依距離由近到遠排序', () => {
    const jobs = [
      makeJob('far', eastOf(4)),
      makeJob('outside', eastOf(6)),
      makeJob('near', eastOf(1.5)),
      makeJob('middle', eastOf(2.5)),
    ]

    const result = searchJobs(jobs, { center, radiusKm: 5, employmentFilter: 'all' })

    expect(result.jobs.map((item) => item.job.id)).toEqual(['near', 'middle', 'far'])
    expect(result.jobs.map((item) => item.distanceKm)).toEqual([
      expect.closeTo(1.5, 6),
      expect.closeTo(2.5, 6),
      expect.closeTo(4, 6),
    ])
  })

  it('剛好落在搜尋範圍邊界上的職缺算符合', () => {
    const onEdge = makeJob('edge', { lat: 25.08, lng: 121.55 })
    // 搜尋範圍正好等於該職缺的距離
    const radiusKm = searchJobs([onEdge], {
      center: DEFAULT_LOCATION,
      radiusKm: 30,
      employmentFilter: 'all',
    }).jobs[0].distanceKm

    const result = searchJobs([onEdge], {
      center: DEFAULT_LOCATION,
      radiusKm,
      employmentFilter: 'all',
    })

    expect(result.jobs.map((item) => item.job.id)).toEqual(['edge'])
  })

  it('搜尋範圍 1 公里與 30 公里的上下限都能使用', () => {
    const jobs = [
      makeJob('a', eastOf(0.9)),
      makeJob('b', eastOf(1.1)),
      makeJob('c', eastOf(29.9)),
      makeJob('d', eastOf(30.1)),
    ]

    expect(
      searchJobs(jobs, { center, radiusKm: 1, employmentFilter: 'all' }).jobs.map((i) => i.job.id),
    ).toEqual(['a'])
    expect(
      searchJobs(jobs, { center, radiusKm: 30, employmentFilter: 'all' }).jobs.map((i) => i.job.id),
    ).toEqual(['a', 'b', 'c'])
  })

  it('正職篩選回傳所有包含正職的職缺，打工同理；兩者皆是的職缺兩邊都會出現', () => {
    const jobs = [
      makeJob('ft', eastOf(1), ['fullTime']),
      makeJob('pt', eastOf(2), ['partTime']),
      makeJob('both', eastOf(3), ['fullTime', 'partTime']),
    ]

    const ids = (employmentFilter: 'all' | 'fullTime' | 'partTime') =>
      searchJobs(jobs, { center, radiusKm: 5, employmentFilter }).jobs.map((i) => i.job.id)

    expect(ids('all')).toEqual(['ft', 'pt', 'both'])
    expect(ids('fullTime')).toEqual(['ft', 'both'])
    expect(ids('partTime')).toEqual(['pt', 'both'])
  })

  it('回傳同一搜尋中心與搜尋範圍下全部、正職、打工各自的筆數，不受篩選影響', () => {
    const jobs = [
      makeJob('ft', eastOf(1), ['fullTime']),
      makeJob('pt1', eastOf(2), ['partTime']),
      makeJob('pt2', eastOf(2.2), ['partTime']),
      makeJob('both', eastOf(3), ['fullTime', 'partTime']),
      makeJob('outside', eastOf(8), ['fullTime']),
    ]

    const result = searchJobs(jobs, { center, radiusKm: 5, employmentFilter: 'partTime' })

    expect(result.counts).toEqual({ all: 4, fullTime: 2, partTime: 3 })
  })
})

describe('座標是否在搜尋範圍內', () => {
  it('範圍內與剛好在邊界上的座標算在範圍內，超出的不算', () => {
    expect(isWithinSearchArea(eastOf(4.9), { center, radiusKm: 5 })).toBe(true)
    expect(isWithinSearchArea(eastOf(5), { center, radiusKm: 5 })).toBe(true)
    expect(isWithinSearchArea(eastOf(5.1), { center, radiusKm: 5 })).toBe(false)
  })
})
