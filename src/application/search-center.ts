// 搜尋中心：計算職缺距離所依據的座標，以及它從哪裡來
import type { Coordinates } from '../domain/coordinates'
import type { GeolocationFailure } from './geolocation'

/**
 * 搜尋中心的四種來源（規格「領域模型」）：我的位置、預設位置、
 * 地圖中心（拖曳地圖後按「搜尋此區域」）、選取的地址（地址搜尋框）；
 * 另有進入網頁後第一次定位還沒有結果的過渡狀態，這段期間暫以預設位置查詢。
 */
export type SearchCenter =
  | { readonly source: 'locating'; readonly coordinates: Coordinates }
  | { readonly source: 'myLocation'; readonly coordinates: Coordinates }
  /** 無法取得我的位置時改用；reason 用來告訴使用者為什麼不是實際位置 */
  | {
      readonly source: 'defaultLocation'
      readonly coordinates: Coordinates
      readonly reason: GeolocationFailure
    }
  | { readonly source: 'mapCenter'; readonly coordinates: Coordinates }
  /** address 是選取的地址文字，顯示在畫面上說明目前以哪裡為中心 */
  | { readonly source: 'address'; readonly coordinates: Coordinates; readonly address: string }
