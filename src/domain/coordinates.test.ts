import { describe, expect, it } from 'vitest'
import { distanceKm } from './coordinates'

describe('距離計算（Haversine）', () => {
  it('同一點的距離為 0', () => {
    expect(distanceKm({ lat: 25.0478, lng: 121.517 }, { lat: 25.0478, lng: 121.517 })).toBe(0)
  })

  it('赤道上經度相差 1 度約為 111.195 公里（地球半徑 6371 公里）', () => {
    expect(distanceKm({ lat: 0, lng: 0 }, { lat: 0, lng: 1 })).toBeCloseTo(111.195, 3)
  })

  it('經度跨越 180 度線時取較短的一側', () => {
    expect(distanceKm({ lat: 0, lng: 179.5 }, { lat: 0, lng: -179.5 })).toBeCloseTo(111.195, 3)
  })

  it('北極到赤道為四分之一圓周', () => {
    expect(distanceKm({ lat: 90, lng: 0 }, { lat: 0, lng: 0 })).toBeCloseTo(10007.543, 3)
  })
})
