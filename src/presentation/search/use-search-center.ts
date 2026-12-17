import { useCallback, useEffect, useRef, useState } from 'react'
import type { GeolocationService } from '../../application/geolocation'
import type { SearchCenter } from '../../application/search-center'
import { DEFAULT_LOCATION, type Coordinates } from '../../domain/coordinates'

/**
 * 搜尋中心與我的位置：進入網頁時請求定位，成功就以我的位置作為搜尋中心，
 * 失敗（拒絕、不支援、其他）則改用預設位置。「回到我的位置」會重新定位一次，規則相同。
 * 兩者都只存在記憶體中，不保存；重新整理後重新定位。
 */
export function useSearchCenter(geolocation: GeolocationService) {
  // null 代表第一次定位還沒有結果
  const [searchCenter, setSearchCenter] = useState<SearchCenter | null>(null)
  // 最近一次取得的我的位置；搜尋中心換成其他來源（工單 07）時仍保留，供地圖標示
  const [myLocation, setMyLocation] = useState<Coordinates | null>(null)
  const [locating, setLocating] = useState(true)
  // 只採用最後一次請求的結果：StrictMode 重複執行 effect、或連按按鈕時，較早的結果直接忽略
  const latestRequest = useRef(0)

  // 定位中的狀態由呼叫端先設好（初始值即為定位中），這裡只在結果回來後更新
  const locate = useCallback(() => {
    const request = ++latestRequest.current
    return geolocation.getCurrentLocation().then((result) => {
      if (request !== latestRequest.current) return
      setLocating(false)
      if (result.ok) {
        // 複製一份：每次定位都是新的物件，地圖才會把它當成新的搜尋中心移過去
        const location = { ...result.location }
        setMyLocation(location)
        setSearchCenter({ source: 'myLocation', coordinates: location })
      } else {
        setSearchCenter({
          source: 'defaultLocation',
          coordinates: { ...DEFAULT_LOCATION },
          reason: result.reason,
        })
      }
    })
  }, [geolocation])

  useEffect(() => {
    void locate()
    // 卸載後讓尚未回來的結果失效
    return () => {
      latestRequest.current += 1
    }
  }, [locate])

  const returnToMyLocation = () => {
    setLocating(true)
    return locate()
  }

  return { searchCenter, myLocation, locating, returnToMyLocation }
}
