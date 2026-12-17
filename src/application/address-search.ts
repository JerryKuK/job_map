// 地址搜尋的介面（工單 07 以 Places Autocomplete 實作；此刻只定義形狀）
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

export interface AddressSearchService {
  suggest(input: string): Promise<readonly AddressSuggestion[]>
  resolve(suggestion: AddressSuggestion): Promise<ResolvedAddress>
}
