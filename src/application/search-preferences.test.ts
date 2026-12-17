import { describe, expect, it } from 'vitest'
import { parseSearchPreferences } from './search-preferences'

describe('搜尋偏好的解析', () => {
  it('合法的保存值原樣讀回', () => {
    expect(parseSearchPreferences({ radiusKm: 12, employmentFilter: 'partTime' })).toEqual({
      radiusKm: 12,
      employmentFilter: 'partTime',
    })
  })

  it.each([undefined, null, 'garbage', 42, []])('保存值 %j 不是物件時整組回到預設值', (raw) => {
    expect(parseSearchPreferences(raw)).toEqual({ radiusKm: 5, employmentFilter: 'all' })
  })

  it.each([0, 31, 2.5, '10', null])('搜尋範圍 %j 不合法時只有搜尋範圍回到 5 公里', (radiusKm) => {
    expect(parseSearchPreferences({ radiusKm, employmentFilter: 'fullTime' })).toEqual({
      radiusKm: 5,
      employmentFilter: 'fullTime',
    })
  })

  it.each([1, 30])('搜尋範圍邊界 %i 公里可以保存', (radiusKm) => {
    expect(parseSearchPreferences({ radiusKm, employmentFilter: 'all' }).radiusKm).toBe(radiusKm)
  })

  it.each(['part-time', '', 3, undefined])(
    '分頁 %j 不合法時只有分頁回到全部',
    (employmentFilter) => {
      expect(parseSearchPreferences({ radiusKm: 8, employmentFilter })).toEqual({
        radiusKm: 8,
        employmentFilter: 'all',
      })
    },
  )
})
