// 瀏覽器與 Google 這一側的服務組合：由組裝點注入真的實作，測試時注入假的實作
import { createContext, useContext, type ComponentType } from 'react'
import type { GeolocationService } from '../application/geolocation'
import type { MapViewProps } from '../application/map-view'

/**
 * 地圖、定位、地址搜尋統一由這組介面提供。
 * 工單 07 再加入 addressSearch（AddressSearchService），型別見 application 層。
 */
export interface BrowserServices {
  readonly MapView: ComponentType<MapViewProps>
  /** 取得我的位置 */
  readonly geolocation: GeolocationService
}

export const BrowserServicesContext = createContext<BrowserServices | null>(null)

export function useBrowserServices(): BrowserServices {
  const services = useContext(BrowserServicesContext)
  if (!services) {
    throw new Error('useBrowserServices 必須在 BrowserServicesContext.Provider 內使用')
  }
  return services
}
