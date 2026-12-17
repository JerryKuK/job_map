import { describe, expect, it } from 'vitest'
import { distanceKm, isValidCoordinates } from './coordinates'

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

describe('座標範圍', () => {
  it('緯度在 ±90、經度在 ±180 以內（含邊界）為有效', () => {
    expect(isValidCoordinates({ lat: 25.0478, lng: 121.517 })).toBe(true)
    expect(isValidCoordinates({ lat: 90, lng: -180 })).toBe(true)
    expect(isValidCoordinates({ lat: -90, lng: 180 })).toBe(true)
  })

  it.each([
    ['緯度超過 90', { lat: 90.1, lng: 0 }],
    ['緯度低於 -90', { lat: -90.1, lng: 0 }],
    ['經度超過 180', { lat: 0, lng: 180.1 }],
    ['經度低於 -180', { lat: 0, lng: -180.1 }],
    ['緯度不是數字', { lat: Number.NaN, lng: 0 }],
    ['經度是無限大', { lat: 0, lng: Number.POSITIVE_INFINITY }],
  ])('%s時無效', (_label, coordinates) => {
    expect(isValidCoordinates(coordinates)).toBe(false)
  })
})
