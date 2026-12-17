// AddressSearchService 的 Google 實作：新版 Places API 的 Autocomplete Data API
// （AutocompleteSuggestion + Place.fetchFields），不使用 Geocoding；只在瀏覽器驗證
import { importLibrary, setOptions } from '@googlemaps/js-api-loader'
import type {
  AddressSearchService,
  AddressSuggestion,
  ResolvedAddress,
} from '../../application/address-search'

export interface GoogleAddressSearchConfig {
  readonly apiKey?: string
}

/** 只建議台灣境內的地點 */
const REGION_CODES = ['tw']

/**
 * 取得 places 函式庫。地圖（@vis.gl/react-google-maps 的 APIProvider）通常已載入 Maps JavaScript API，
 * 此時直接用全域的 importLibrary；還沒載入時才以相同的語言與地區設定自行載入。
 */
function createPlacesLoader(apiKey: string) {
  let places: Promise<google.maps.PlacesLibrary> | null = null
  return () => {
    if (!places) {
      const globalImport = window.google?.maps?.importLibrary
      if (globalImport) {
        places = globalImport('places') as Promise<google.maps.PlacesLibrary>
      } else {
        setOptions({ key: apiKey, v: 'weekly', language: 'zh-TW', region: 'TW' })
        places = importLibrary('places')
      }
      // 載入失敗（例如網路斷線）時不快取，下次輸入再試
      places.catch(() => {
        places = null
      })
    }
    return places
  }
}

export function createGoogleAddressSearch({
  apiKey,
}: GoogleAddressSearchConfig): AddressSearchService {
  const key = apiKey?.trim()
  const loadPlaces = key ? createPlacesLoader(key) : null
  // 一次搜尋（多次建議 + 一次取得座標）共用一個 session token，Google 以一次計費；
  // 取得座標後 session 結束，下次輸入換新的
  let sessionToken: google.maps.places.AutocompleteSessionToken | null = null
  // 最近一次建議對應的 PlacePrediction，選取時用它取得座標
  let predictions = new Map<string, google.maps.places.PlacePrediction>()

  return {
    availability: key ? 'available' : 'missingApiKey',

    async suggest(input: string): Promise<readonly AddressSuggestion[]> {
      if (!loadPlaces) throw new Error('尚未設定 Google Maps 金鑰')
      const places = await loadPlaces()
      sessionToken ??= new places.AutocompleteSessionToken()
      const { suggestions } = await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input,
        sessionToken,
        includedRegionCodes: REGION_CODES,
        language: 'zh-TW',
        region: 'tw',
      })
      predictions = new Map()
      return suggestions.flatMap(({ placePrediction }) => {
        if (!placePrediction) return []
        predictions.set(placePrediction.placeId, placePrediction)
        return [{ id: placePrediction.placeId, text: placePrediction.text.text }]
      })
    },

    async resolve(suggestion: AddressSuggestion): Promise<ResolvedAddress> {
      const prediction = predictions.get(suggestion.id)
      if (!prediction) throw new Error('找不到這個地址建議，請重新輸入')
      const place = prediction.toPlace()
      try {
        // 只取需要的欄位（影響計費）
        await place.fetchFields({ fields: ['formattedAddress', 'location'] })
      } finally {
        sessionToken = null
      }
      if (!place.location) throw new Error('這個地點沒有座標')
      return {
        address: place.formattedAddress ?? suggestion.text,
        location: place.location.toJSON(),
      }
    },
  }
}
