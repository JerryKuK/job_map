import { describe, expect, it } from 'vitest'
import { DEFAULT_SEARCH_RADIUS_KM, isValidSearchRadius } from './search-radius'

describe('搜尋範圍', () => {
  it('預設為 5 公里', () => {
    expect(DEFAULT_SEARCH_RADIUS_KM).toBe(5)
  })

  it.each([1, 5, 30])('%i 公里是有效的搜尋範圍', (km) => {
    expect(isValidSearchRadius(km)).toBe(true)
  })

  it.each([0, 31, 2.5, -1, Number.NaN])('%s 公里不是有效的搜尋範圍', (km) => {
    expect(isValidSearchRadius(km)).toBe(false)
  })
})
