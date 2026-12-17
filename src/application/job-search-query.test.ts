import { describe, expect, it } from 'vitest'
import { createDefaultJobSearchQuery } from './job-search-query'

describe('預設的職缺查詢條件', () => {
  it('以台北車站為搜尋中心、搜尋範圍 5 公里、僱用類型為全部', () => {
    expect(createDefaultJobSearchQuery()).toEqual({
      center: { lat: 25.0478, lng: 121.517 },
      radiusKm: 5,
      employmentFilter: 'all',
    })
  })
})
