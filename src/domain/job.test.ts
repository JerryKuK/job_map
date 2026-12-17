import { describe, expect, it } from 'vitest'
import {
  employmentCombinationOf,
  jobDraftViolations,
  type JobDraft,
  SALARY_KIND_OF,
  salaryRangeViolation,
  salaryRuleViolations,
} from './job'

describe('薪資區間', () => {
  it('最低與最高都是正整數且最低不高於最高時有效', () => {
    expect(salaryRangeViolation({ min: 30000, max: 45000 })).toBeNull()
    expect(salaryRangeViolation({ min: 200, max: 200 })).toBeNull()
  })

  it('最低或最高不是正整數時無效', () => {
    expect(salaryRangeViolation({ min: 0, max: 100 })).toBe('minNotPositiveInteger')
    expect(salaryRangeViolation({ min: -5, max: 100 })).toBe('minNotPositiveInteger')
    expect(salaryRangeViolation({ min: 190.5, max: 220 })).toBe('minNotPositiveInteger')
    expect(salaryRangeViolation({ min: Number.NaN, max: 220 })).toBe('minNotPositiveInteger')
    expect(salaryRangeViolation({ min: 190, max: 0 })).toBe('maxNotPositiveInteger')
  })

  it('最低高於最高時無效', () => {
    expect(salaryRangeViolation({ min: 50000, max: 40000 })).toBe('minAboveMax')
  })
})

describe('僱用類型與薪資的規則', () => {
  const monthly = { min: 30000, max: 40000 }
  const hourly = { min: 190, max: 220 }

  it('正職有月薪、打工有時薪、兩者皆是兩組都有時符合', () => {
    expect(salaryRuleViolations(['fullTime'], { monthly })).toEqual([])
    expect(salaryRuleViolations(['partTime'], { hourly })).toEqual([])
    expect(salaryRuleViolations(['fullTime', 'partTime'], { monthly, hourly })).toEqual([])
  })

  it('沒有任何僱用類型時不符合', () => {
    expect(salaryRuleViolations([], {})).toEqual(['noEmploymentType'])
  })

  it('包含正職卻沒有月薪、包含打工卻沒有時薪時不符合', () => {
    expect(salaryRuleViolations(['fullTime', 'partTime'], {})).toEqual([
      'monthlyRequired',
      'hourlyRequired',
    ])
  })

  it('不包含某僱用類型時不得保留該組薪資', () => {
    expect(salaryRuleViolations(['fullTime'], { monthly, hourly })).toEqual(['hourlyNotAllowed'])
    expect(salaryRuleViolations(['partTime'], { monthly, hourly })).toEqual(['monthlyNotAllowed'])
  })

  it('薪資區間本身無效時也不符合', () => {
    expect(salaryRuleViolations(['fullTime'], { monthly: { min: 5, max: 1 } })).toEqual([
      'monthlyInvalid',
    ])
  })
})

describe('僱用類型組合', () => {
  it('只有正職、只有打工、兩者皆是', () => {
    expect(employmentCombinationOf(['fullTime'])).toBe('fullTime')
    expect(employmentCombinationOf(['partTime'])).toBe('partTime')
    expect(employmentCombinationOf(['partTime', 'fullTime'])).toBe('both')
  })
})

describe('僱用類型與薪資種類的對應', () => {
  it('正職以月薪計酬，打工以時薪計酬', () => {
    expect(SALARY_KIND_OF.fullTime).toBe('monthly')
    expect(SALARY_KIND_OF.partTime).toBe('hourly')
  })
})

describe('職缺內容的規則', () => {
  const valid: JobDraft = {
    title: '咖啡師',
    companyName: '好咖啡有限公司',
    employmentTypes: ['partTime'],
    salary: { hourly: { min: 190, max: 220 } },
    address: '台北市中正區北平西路 3 號',
    location: { lat: 25.0478, lng: 121.517 },
    description: '負責沖煮咖啡',
  }

  it('全部符合時沒有違規', () => {
    expect(jobDraftViolations(valid)).toEqual([])
  })

  it('文字欄位去掉頭尾空白後是空的，視為未填', () => {
    expect(jobDraftViolations({ ...valid, title: '  ', description: '' })).toEqual([
      { field: 'title', rule: 'required' },
      { field: 'description', rule: 'required' },
    ])
  })

  it('文字欄位剛好等於字數上限可以，超過一個字就違規', () => {
    expect(jobDraftViolations({ ...valid, companyName: '字'.repeat(100) })).toEqual([])
    expect(jobDraftViolations({ ...valid, address: '字'.repeat(201) })).toEqual([
      { field: 'address', rule: 'tooLong' },
    ])
  })

  it('位置超出座標範圍（緯度 ±90、經度 ±180）時違規', () => {
    expect(jobDraftViolations({ ...valid, location: { lat: 90.1, lng: 121.517 } })).toEqual([
      { field: 'location', rule: 'outOfRange' },
    ])
    expect(jobDraftViolations({ ...valid, location: { lat: 25.0478, lng: -180.1 } })).toEqual([
      { field: 'location', rule: 'outOfRange' },
    ])
  })

  it('僱用類型與薪資的違規一併列出', () => {
    expect(jobDraftViolations({ ...valid, title: '', employmentTypes: ['fullTime'] })).toEqual([
      { field: 'title', rule: 'required' },
      { field: 'salary', rule: 'monthlyRequired' },
      { field: 'salary', rule: 'hourlyNotAllowed' },
    ])
  })
})
