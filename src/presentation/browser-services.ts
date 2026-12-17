// 瀏覽器與 Google 這一側的服務組合：由組裝點注入真的實作，測試時注入假的實作
import { createContext, useContext, type ComponentType } from 'react'
import type { AddressSearchService } from '../application/address-search'
import type { GeolocationService } from '../application/geolocation'
import type { LocationPickerProps, MapViewProps } from '../application/map-view'

/** 地圖、定位、地址搜尋統一由這組介面提供 */
export interface BrowserServices {
  readonly MapView: ComponentType<MapViewProps>
  /** 職缺表單中可拖動圖釘的小地圖 */
  readonly LocationPicker: ComponentType<LocationPickerProps>
  /** 取得我的位置 */
  readonly geolocation: GeolocationService
  /** 地址建議與選取後的座標（地址搜尋框使用） */
  readonly addressSearch: AddressSearchService
}

export const BrowserServicesContext = createContext<BrowserServices | null>(null)

export function useBrowserServices(): BrowserServices {
  const services = useContext(BrowserServicesContext)
  if (!services) {
    throw new Error('useBrowserServices 必須在 BrowserServicesContext.Provider 內使用')
  }
  return services
}
