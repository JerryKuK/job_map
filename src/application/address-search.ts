// 地址搜尋的介面：正式版以 Google Places Autocomplete（新版）與 Geocoding 實作，測試換成假的實作
import type { Coordinates } from '../domain/coordinates'

/** 輸入文字時的一筆地址建議 */
export interface AddressSuggestion {
  readonly id: string
  readonly text: string
}

/** 選取建議後取得的地址與座標 */
export interface ResolvedAddress {
  readonly address: string
  readonly location: Coordinates
}

/**
 * 三個方法失敗時都以 rejected Promise 表示（例如網路斷線、金鑰未啟用對應的 API），
 * 由呼叫端顯示錯誤。
 */
export interface AddressSearchService {
  /**
   * 是否可以使用。完全沒有設定 Google Maps 金鑰時為 missingApiKey：搜尋框直接停用並說明原因，
   * 與「有金鑰但 Places API 失敗」（呼叫時才知道）區分開。
   */
  readonly availability: 'available' | 'missingApiKey'
  /** 依輸入文字取得地址建議 */
  suggest(input: string): Promise<readonly AddressSuggestion[]>
  /** 取得選取建議的格式化地址與座標 */
  resolve(suggestion: AddressSuggestion): Promise<ResolvedAddress>
  /**
   * 以座標反查該處的地址（職缺表單拖動圖釘後使用）。
   * 該處沒有地址（例如海上、山區）時也以 rejected Promise 表示。
   */
  addressAt(location: Coordinates): Promise<string>
}
