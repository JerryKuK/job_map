import type { SearchCenter } from '../../application/search-center'
import { DEFAULT_LOCATION_NAME } from '../../domain/coordinates'

/** 開頭的郵遞區號（3 碼、5 碼或 6 碼），可能緊接地址或隔一個空格 */
const LEADING_POSTAL_CODE = /^\d{3,6}\s*/
/** 與中文字相鄰的空白（例如 Google 格式化地址中「45 號」的空格） */
const SPACE_NEXT_TO_CJK = /\s+(?=\p{Script=Han})|(?<=\p{Script=Han})\s+/gu

/** 標題上顯示的地址：去掉開頭的郵遞區號，並合併中文與門牌號之間多餘的空格 */
function displayAddress(address: string): string {
  return address.trim().replace(LEADING_POSTAL_CODE, '').replace(SPACE_NEXT_TO_CJK, '')
}

/** 搜尋中心在畫面上的名稱；null 代表第一次定位還沒有結果 */
export function searchCenterLabel(searchCenter: SearchCenter | null): string {
  switch (searchCenter?.source) {
    case undefined:
      return `定位中，暫以${DEFAULT_LOCATION_NAME}`
    case 'myLocation':
      return '我的位置'
    case 'defaultLocation':
      return DEFAULT_LOCATION_NAME
    case 'mapCenter':
      return '地圖中心'
    case 'address':
      return displayAddress(searchCenter.address)
  }
}
