import { describe, expect, it } from 'vitest'
import { DEFAULT_LOCATION, distanceKm } from '../../domain/coordinates'
import { createSeedJobs } from './seed-jobs'

describe('初始職缺', () => {
  const jobs = createSeedJobs()

  it('共 100 筆：純正職 45、純打工 45、兩者皆是 10', () => {
    const key = (types: readonly string[]) => [...types].sort().join('+')
    const tally = jobs.reduce<Record<string, number>>((acc, job) => {
      acc[key(job.employmentTypes)] = (acc[key(job.employmentTypes)] ?? 0) + 1
      return acc
    }, {})

    expect(jobs).toHaveLength(100)
    expect(tally).toEqual({ fullTime: 45, partTime: 45, 'fullTime+partTime': 10 })
  })

  it('座標都在台北車站 15 公里內', () => {
    for (const job of jobs) {
      expect(distanceKm(DEFAULT_LOCATION, job.location)).toBeLessThanOrEqual(15)
    }
  })

  it('每次產生的內容都相同', () => {
    expect(createSeedJobs()).toEqual(jobs)
  })

  it('識別碼不重複', () => {
    expect(new Set(jobs.map((job) => job.id)).size).toBe(100)
  })

  it('薪資與僱用類型相符：正職有月薪、打工有時薪，區間為正整數且最低不高於最高', () => {
    for (const job of jobs) {
      const isFullTime = job.employmentTypes.includes('fullTime')
      const isPartTime = job.employmentTypes.includes('partTime')
      expect(job.salary.monthly !== undefined).toBe(isFullTime)
      expect(job.salary.hourly !== undefined).toBe(isPartTime)
      for (const range of [job.salary.monthly, job.salary.hourly]) {
        if (!range) continue
        expect(Number.isInteger(range.min) && range.min > 0).toBe(true)
        expect(Number.isInteger(range.max) && range.max >= range.min).toBe(true)
      }
    }
  })
})
