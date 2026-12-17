import { useState } from 'react'
import type { AddressSearchService, ResolvedAddress } from '../../application/address-search'
import type { Coordinates } from '../../domain/coordinates'
import { useLatestRequest } from '../shared/use-latest-request'

/** 拖動圖釘後反查地址的進度；looking 時 location 是圖釘被拖到的位置 */
type PinAddressLookup =
  | { readonly status: 'idle' }
  | { readonly status: 'looking'; readonly location: Coordinates }
  | { readonly status: 'failed' }

const IDLE: PinAddressLookup = { status: 'idle' }

/**
 * 職缺表單拖動圖釘後，以座標反查地址。
 * 反查成功才以 onFound 交出新的地址與座標，兩者永遠是一對；
 * 反查不到或失敗時不交出任何東西，表單維持拖之前的地址與座標。
 * 連續拖動只採用最後一次的結果。
 */
export function usePinAddressLookup(
  addressSearch: AddressSearchService,
  onFound: (found: ResolvedAddress) => void,
) {
  const [lookup, setLookup] = useState<PinAddressLookup>(IDLE)
  // 反查到新地址幾次；地址框以它為 key，重建後顯示新地址
  const [foundCount, setFoundCount] = useState(0)
  const requests = useLatestRequest()

  return {
    /** 反查還沒回來時，圖釘被拖到的位置；其餘時候為 null */
    pendingLocation: lookup.status === 'looking' ? lookup.location : null,
    /** 最近一次反查不到地址或失敗 */
    failed: lookup.status === 'failed',
    foundCount,
    /** 使用者把圖釘拖到 location：開始反查該處的地址 */
    pinDraggedTo(location: Coordinates) {
      const isLatest = requests.start()
      setLookup({ status: 'looking', location })
      addressSearch.addressAt(location).then(
        (address) => {
          if (!isLatest()) return
          setLookup(IDLE)
          setFoundCount((count) => count + 1)
          onFound({ address, location })
        },
        () => {
          if (isLatest()) setLookup({ status: 'failed' })
        },
      )
    },
    /** 重新選取或修改地址時放棄還沒回來的反查，避免它晚到後蓋掉使用者的選擇 */
    cancel() {
      requests.cancel()
      setLookup(IDLE)
    },
  }
}
