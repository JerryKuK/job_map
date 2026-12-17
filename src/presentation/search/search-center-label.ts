import type { SearchCenter } from '../../application/search-center'

/** 搜尋中心在畫面上的名稱；null 代表第一次定位還沒有結果 */
export function searchCenterLabel(searchCenter: SearchCenter | null): string {
  switch (searchCenter?.source) {
    case undefined:
      return '定位中，暫以台北車站'
    case 'myLocation':
      return '我的位置'
    case 'defaultLocation':
      return '台北車站'
    case 'mapCenter':
      return '地圖中心'
    case 'address':
      return searchCenter.address
  }
}
