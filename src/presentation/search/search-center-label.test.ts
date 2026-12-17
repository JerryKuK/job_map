import { describe, expect, it } from 'vitest'
import { searchCenterLabel } from './search-center-label'

describe('搜尋中心在標題上的名稱', () => {
  it('選取的地址去掉開頭的郵遞區號，並合併門牌號前多餘的空格', () => {
    expect(
      searchCenterLabel({
        source: 'address',
        coordinates: { lat: 25.04, lng: 121.56 },
        address: '110臺北市信義區西村里市府路45 號',
      }),
    ).toBe('臺北市信義區西村里市府路45號')
  })

  it('郵遞區號與地址之間有空格、或為 3+2 碼時也會去掉', () => {
    const label = (address: string) =>
      searchCenterLabel({ source: 'address', coordinates: { lat: 0, lng: 0 }, address })
    expect(label('100 台北市中正區北平西路 3 號')).toBe('台北市中正區北平西路3號')
    expect(label('10048台北市中正區忠孝西路一段49號')).toBe('台北市中正區忠孝西路一段49號')
  })

  it('預設位置與定位中顯示預設位置的名稱', () => {
    expect(
      searchCenterLabel({
        source: 'defaultLocation',
        coordinates: { lat: 25.0478, lng: 121.517 },
        reason: 'denied',
      }),
    ).toBe('台北車站')
    expect(searchCenterLabel(null)).toBe('定位中，暫以台北車站')
  })
})
