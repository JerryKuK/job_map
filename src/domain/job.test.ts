import { describe, expect, it } from 'vitest'
import { salaryRangeViolation, salaryRuleViolations } from './job'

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
