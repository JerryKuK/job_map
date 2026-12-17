// 工廠：依金鑰與 Map ID 設定建立符合 MapView、LocationPicker 介面的 Google 地圖元件（由組裝點呼叫）；
// 元件本身在 GoogleMapView.tsx
import { createElement, type ComponentType } from 'react'
import type { LocationPickerProps, MapViewProps } from '../../application/map-view'
import { GoogleLocationPicker, GoogleMapView } from './GoogleMapView'

/** 未設定 VITE_GOOGLE_MAPS_MAP_ID 時使用 Google 的示範 Map ID（AdvancedMarker 需要 Map ID） */
export const DEMO_MAP_ID = 'DEMO_MAP_ID'

export interface GoogleMapsConfig {
  readonly apiKey?: string
  readonly mapId?: string
}

export function createGoogleMapView({
  apiKey,
  mapId,
}: GoogleMapsConfig): ComponentType<MapViewProps> {
  const resolvedMapId = mapId?.trim() || DEMO_MAP_ID
  function ConfiguredGoogleMapView(props: MapViewProps) {
    return createElement(GoogleMapView, { ...props, apiKey, mapId: resolvedMapId })
  }
  return ConfiguredGoogleMapView
}

/** 依設定建立職缺表單中選位置的小地圖（共用同一組金鑰與 Map ID） */
export function createGoogleLocationPicker({
  apiKey,
  mapId,
}: GoogleMapsConfig): ComponentType<LocationPickerProps> {
  const resolvedMapId = mapId?.trim() || DEMO_MAP_ID
  function ConfiguredGoogleLocationPicker(props: LocationPickerProps) {
    return createElement(GoogleLocationPicker, { ...props, apiKey, mapId: resolvedMapId })
  }
  return ConfiguredGoogleLocationPicker
}
