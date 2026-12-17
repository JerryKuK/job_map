import type { MapViewProps } from '../../application/map-view'
// 只測不必真的載入 Google 地圖就能觀察的錯誤提示；地圖、標記與聚合本身以 Playwright MCP 驗證
import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { DEFAULT_LOCATION } from '../../domain/coordinates'
import { resetGoogleMapsAuthFailure } from './auth-failure'
import { createGoogleMapView } from './google-maps-factory'

const props: MapViewProps = {
  center: DEFAULT_LOCATION,
  myLocation: null,
  radiusKm: 5,
  markers: [],
  selectedJobId: null,
  onSelectJob: () => {},
  onUserMoveEnd: () => {},
  viewedLocation: null,
  camera: { seq: 0, to: 'searchArea' },
}

describe('Google 地圖的錯誤提示', () => {
  afterEach(() => resetGoogleMapsAuthFailure())

  it('沒有金鑰時，地圖區塊顯示錯誤提示', () => {
    const GoogleMapView = createGoogleMapView({ apiKey: '' })
    render(<GoogleMapView {...props} />)

    expect(screen.getByRole('alert')).toHaveTextContent('尚未設定 Google Maps 金鑰')
  })

  it('Google 回報金鑰無效（gm_authFailure）時，地圖區塊顯示錯誤提示', () => {
    const GoogleMapView = createGoogleMapView({ apiKey: 'invalid-key-for-test' })
    render(<GoogleMapView {...props} />)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    act(() => window.gm_authFailure?.())

    expect(screen.getByRole('alert')).toHaveTextContent('Google Maps 金鑰無效')
  })
})
