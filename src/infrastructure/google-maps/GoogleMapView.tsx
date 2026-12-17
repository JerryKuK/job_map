// MapView 介面的 Google Maps 實作（@vis.gl/react-google-maps）；只在瀏覽器以 Playwright MCP 驗證
import { APIProvider, ControlPosition, Map } from '@vis.gl/react-google-maps'
import { useRef, useState, type ReactNode } from 'react'
import type { LocationPickerProps, MapViewProps } from '../../application/map-view'
import { useGoogleMapsAuthFailed } from './auth-failure'
import {
  FocusFollower,
  FocusMarker,
  MyLocationMarker,
  PickerPin,
  SearchAreaFitter,
  SearchRadiusCircle,
  SelectedJobFollower,
  type CameraIntent,
} from './map-overlays'
import { ClusteredJobMarkers } from './clustered-job-markers'

const DEFAULT_ZOOM = 13

interface GoogleMapsSettings {
  readonly apiKey: string | undefined
  /** 已決定好的 Map ID（未設定時由工廠函式換成示範 Map ID） */
  readonly mapId: string
}

function MapError({ title, detail }: { title: string; detail: string }) {
  return (
    <div
      role="alert"
      className="flex h-full flex-col items-center justify-center gap-1 bg-slate-100 p-6 text-center"
    >
      <p className="font-semibold text-red-700">{title}</p>
      <p className="text-sm text-slate-600">{detail}</p>
    </div>
  )
}

/** 檢查金鑰並載入 Google Maps；錯誤只顯示在地圖區塊內，不往外拋，清單等其餘功能照常運作 */
function GoogleMapsGuard({
  apiKey,
  children,
}: {
  apiKey: string | undefined
  children: ReactNode
}) {
  const authFailed = useGoogleMapsAuthFailed()
  const [loadFailed, setLoadFailed] = useState(false)

  if (!apiKey?.trim()) {
    return (
      <MapError
        title="尚未設定 Google Maps 金鑰，地圖無法顯示"
        detail="請在 .env.local 設定 VITE_GOOGLE_MAPS_API_KEY 後重新啟動；職缺清單仍可使用。"
      />
    )
  }
  if (authFailed) {
    return (
      <MapError
        title="Google Maps 金鑰無效，地圖無法顯示"
        detail="請確認金鑰正確、已啟用 Maps JavaScript API，且網址限制允許此網站；職缺清單仍可使用。"
      />
    )
  }
  if (loadFailed) {
    return <MapError title="地圖載入失敗" detail="請檢查網路連線後重新整理；職缺清單仍可使用。" />
  }

  return (
    <APIProvider apiKey={apiKey} language="zh-TW" region="TW" onError={() => setLoadFailed(true)}>
      {children}
    </APIProvider>
  )
}

export function GoogleMapView({ apiKey, mapId, ...props }: MapViewProps & GoogleMapsSettings) {
  return (
    <GoogleMapsGuard apiKey={apiKey}>
      <GoogleMapContent mapId={mapId} {...props} />
    </GoogleMapsGuard>
  )
}

/** 選位置的小地圖拉近到街道等級，方便微調圖釘 */
const PICKER_ZOOM = 17

/** 職缺表單中選位置的小地圖：可拖動的圖釘，位置換新時地圖移過去 */
export function GoogleLocationPicker({
  apiKey,
  mapId,
  location,
  onLocationChange,
}: LocationPickerProps & GoogleMapsSettings) {
  return (
    <GoogleMapsGuard apiKey={apiKey}>
      <Map
        mapId={mapId}
        defaultCenter={location}
        defaultZoom={PICKER_ZOOM}
        gestureHandling="greedy"
        clickableIcons={false}
        disableDefaultUI
        zoomControl
        className="h-full w-full"
      >
        <PickerPin location={location} onLocationChange={onLocationChange} />
      </Map>
    </GoogleMapsGuard>
  )
}

function GoogleMapContent({
  mapId,
  center,
  myLocation,
  radiusKm,
  markers,
  selectedJob,
  onSelectJob,
  onUserMoveEnd,
  focus,
}: MapViewProps & { mapId: string }) {
  const cameraIntentRef = useRef<CameraIntent>('searchArea')
  return (
    <Map
      mapId={mapId}
      // 非受控：初始以搜尋中心為中心，之後的移動一律用 panTo，使用者才能自由拖曳
      defaultCenter={center}
      defaultZoom={DEFAULT_ZOOM}
      gestureHandling="greedy"
      clickableIcons={false}
      mapTypeControl={false}
      streetViewControl={false}
      fullscreenControl={false}
      // 縮放／平移控制項放右上：右下角固定有測試面板的齒輪按鈕，放預設的右下會被擋住
      cameraControlOptions={{ position: ControlPosition.RIGHT_TOP }}
      className="h-full w-full"
      // dragend 只在使用者拖曳時觸發，fitBounds、panTo 等程式移動不會觸發
      onDragend={(event) => {
        cameraIntentRef.current = 'user'
        const mapCenter = event.map.getCenter()
        if (mapCenter) onUserMoveEnd(mapCenter.toJSON())
      }}
    >
      <SearchRadiusCircle center={center} radiusKm={radiusKm} />
      {myLocation && <MyLocationMarker location={myLocation} />}
      <ClusteredJobMarkers
        markers={markers}
        selectedJobId={selectedJob?.jobId ?? null}
        onSelectJob={onSelectJob}
      />
      <SearchAreaFitter center={center} radiusKm={radiusKm} cameraIntentRef={cameraIntentRef} />
      <SelectedJobFollower
        markers={markers}
        selectedJob={selectedJob}
        cameraIntentRef={cameraIntentRef}
      />
      {focus && <FocusMarker focus={focus} />}
      <FocusFollower focus={focus ?? null} cameraIntentRef={cameraIntentRef} />
    </Map>
  )
}
