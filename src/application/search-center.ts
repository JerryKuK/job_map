// 搜尋中心：計算職缺距離所依據的座標，以及它從哪裡來
import type { Coordinates } from '../domain/coordinates'
import type { GeolocationFailure } from './geolocation'

/**
 * 搜尋中心的四種來源（規格「領域模型」）。
 * 工單 06 實作我的位置與預設位置；地圖中心（「搜尋此區域」）與選取的地址由工單 07 加入。
 */
export type SearchCenter =
  | { readonly source: 'myLocation'; readonly coordinates: Coordinates }
  /** 無法取得我的位置時改用；reason 用來告訴使用者為什麼不是實際位置 */
  | {
      readonly source: 'defaultLocation'
      readonly coordinates: Coordinates
      readonly reason: GeolocationFailure
    }
  | { readonly source: 'mapCenter'; readonly coordinates: Coordinates }
  | { readonly source: 'address'; readonly coordinates: Coordinates }

export type SearchCenterSource = SearchCenter['source']
