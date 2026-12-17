// 測試用的假地址搜尋：從固定的地址清單找建議，取代 Google Places Autocomplete
import type {
  AddressSearchService,
  AddressSuggestion,
  ResolvedAddress,
} from '../application/address-search'
import type { Coordinates } from '../domain/coordinates'

export interface FakeAddress {
  /** 建議清單上顯示的文字 */
  readonly text: string
  /** 選取後取得的格式化地址 */
  readonly address: string
  readonly location: Coordinates
}

interface FakeAddressSearchOptions {
  /** 取得建議時失敗（例如未啟用 Places API (New)） */
  readonly suggestFails?: boolean
  /** 選取建議、取得座標時失敗 */
  readonly resolveFails?: boolean
  /**
   * 以座標反查地址的行為；未指定時，座標與清單中某個地址相同就回傳該地址，
   * 其餘回傳「假地址 緯度,經度」
   */
  readonly addressAt?: (location: Coordinates) => Promise<string>
}

/** 未指定反查行為時，清單以外的座標反查到的地址 */
export const fakeAddressAt = (location: Coordinates) =>
  `假地址 ${location.lat.toFixed(4)},${location.lng.toFixed(4)}`

/** 建議文字包含輸入內容（忽略空白）的地址都列為建議 */
export function fakeAddressSearch(
  addresses: readonly FakeAddress[],
  { suggestFails = false, resolveFails = false, addressAt }: FakeAddressSearchOptions = {},
): AddressSearchService {
  const normalize = (text: string) => text.replace(/\s/g, '')
  return {
    availability: 'available',
    suggest: async (input) => {
      if (suggestFails) throw new Error('假的地址建議失敗')
      return addresses
        .filter((entry) => normalize(entry.text).includes(normalize(input)))
        .map((entry) => ({ id: entry.text, text: entry.text }))
    },
    resolve: async (suggestion: AddressSuggestion): Promise<ResolvedAddress> => {
      if (resolveFails) throw new Error('假的地址解析失敗')
      const entry = addresses.find((candidate) => candidate.text === suggestion.id)
      if (!entry) throw new Error(`沒有這個建議：${suggestion.id}`)
      return { address: entry.address, location: entry.location }
    },
    addressAt:
      addressAt ??
      (async (location) => {
        const entry = addresses.find(
          (candidate) =>
            candidate.location.lat === location.lat && candidate.location.lng === location.lng,
        )
        return entry ? entry.address : fakeAddressAt(location)
      }),
  }
}

/** 未設定 Google Maps 金鑰時的地址搜尋：無法使用，呼叫一律失敗 */
export function missingApiKeyAddressSearch(): AddressSearchService {
  return {
    availability: 'missingApiKey',
    suggest: () => Promise.reject(new Error('尚未設定 Google Maps 金鑰')),
    resolve: () => Promise.reject(new Error('尚未設定 Google Maps 金鑰')),
    addressAt: () => Promise.reject(new Error('尚未設定 Google Maps 金鑰')),
  }
}

/** 測試共用的地址 */
export const TAIPEI_101_ADDRESS: FakeAddress = {
  text: '台北 101，台灣台北市信義區信義路五段',
  address: '110台灣台北市信義區信義路五段7號',
  location: { lat: 25.033, lng: 121.5654 },
}

export const TAIPEI_STATION_ADDRESS: FakeAddress = {
  text: '台北車站，台灣台北市中正區北平西路',
  address: '100台灣台北市中正區北平西路3號',
  location: { lat: 25.0478, lng: 121.517 },
}
