import { useCallback, useEffect, useRef, useState } from 'react'
import type { ResolvedAddress } from '../../application/address-search'
import type { GeolocationService } from '../../application/geolocation'
import type { SearchCenter } from '../../application/search-center'
import { DEFAULT_LOCATION, type Coordinates } from '../../domain/coordinates'

/**
 * 搜尋中心與我的位置：進入網頁時請求定位，成功就以我的位置作為搜尋中心，
 * 失敗（拒絕、不支援、其他）則改用預設位置。「回到我的位置」會重新定位一次，規則相同。
 * 之後可以換成地圖中心（拖曳地圖再按「搜尋此區域」）或選取的地址。
 * 全部只存在記憶體中，不保存；重新整理後重新定位。
 */
export function useSearchCenter(geolocation: GeolocationService) {
  // 第一次定位還沒有結果時暫以預設位置查詢
  const [searchCenter, setSearchCenter] = useState<SearchCenter>(() => ({
    source: 'locating',
    coordinates: DEFAULT_LOCATION,
  }))
  // 最近一次取得的我的位置；搜尋中心換成其他來源時仍保留，供地圖標示
  const [myLocation, setMyLocation] = useState<Coordinates | null>(null)
  const [locating, setLocating] = useState(true)
  // 使用者拖曳後的地圖中心；有值時顯示「搜尋此區域」，按下才成為搜尋中心
  const [draggedMapCenter, setDraggedMapCenter] = useState<Coordinates | null>(null)
  // 使用者把搜尋中心換成地址以外的來源幾次；地址搜尋框以它為 key，換了就重建成空白的框。
  // 進入網頁時自動定位的結果不算：那時使用者可能正在框裡打字
  const [addressBoxResets, setAddressBoxResets] = useState(0)
  const clearAddressBox = () => setAddressBoxResets((count) => count + 1)
  // 只採用最後一次請求的結果：StrictMode 重複執行 effect、或連按按鈕時，較早的結果直接忽略
  const latestRequest = useRef(0)

  // 每次都建立新的搜尋中心物件：地圖以物件是否換新判斷要不要移回搜尋範圍（座標相同也要移）
  const changeSearchCenter = useCallback((next: SearchCenter) => {
    setDraggedMapCenter(null)
    setSearchCenter(next)
  }, [])

  // 定位中的狀態由呼叫端先設好（初始值即為定位中），這裡只在結果回來後更新
  const locate = useCallback(() => {
    const request = ++latestRequest.current
    return geolocation.getCurrentLocation().then((result) => {
      if (request !== latestRequest.current) return
      setLocating(false)
      if (result.ok) {
        setMyLocation(result.location)
        changeSearchCenter({ source: 'myLocation', coordinates: result.location })
      } else {
        changeSearchCenter({
          source: 'defaultLocation',
          coordinates: DEFAULT_LOCATION,
          reason: result.reason,
        })
      }
    })
  }, [geolocation, changeSearchCenter])

  useEffect(() => {
    void locate()
    // 卸載後讓尚未回來的結果失效
    return () => {
      latestRequest.current += 1
    }
  }, [locate])

  const returnToMyLocation = () => {
    clearAddressBox()
    setLocating(true)
    return locate()
  }

  // 換成地圖中心或地址時，讓還在進行中的定位結果失效，避免它晚到後蓋掉使用者的選擇
  const cancelPendingLocate = () => {
    latestRequest.current += 1
    setLocating(false)
  }

  const searchThisArea = () => {
    if (!draggedMapCenter) return
    cancelPendingLocate()
    clearAddressBox()
    changeSearchCenter({ source: 'mapCenter', coordinates: draggedMapCenter })
  }

  const selectAddress = ({ address, location }: ResolvedAddress) => {
    cancelPendingLocate()
    changeSearchCenter({ source: 'address', coordinates: location, address })
  }

  return {
    searchCenter,
    myLocation,
    locating,
    returnToMyLocation,
    /** 使用者拖曳地圖結束時呼叫；只記下地圖中心，不改變搜尋中心 */
    mapMoved: setDraggedMapCenter,
    /** 是否可以「搜尋此區域」（拖曳過地圖且尚未套用） */
    canSearchThisArea: draggedMapCenter !== null,
    searchThisArea,
    selectAddress,
    /** 地址搜尋框的 key：搜尋中心換成地址以外的來源時改變，框內的選取的地址與打到一半的文字一起清掉 */
    addressBoxKey: addressBoxResets,
  }
}
