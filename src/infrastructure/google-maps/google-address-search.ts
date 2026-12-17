// AddressSearchService 的 Google 實作：地址建議用新版 Places API 的 Autocomplete Data API
// （AutocompleteSuggestion + Place.fetchFields）；以座標反查地址用 Geocoding。只在瀏覽器驗證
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
 * 反查結果中算得上「地址」的類型：門牌、建物、道路、路口。
 * 海上、山區只會查到行政區或 plus code，不當作地址。
 */
const ADDRESS_RESULT_TYPES = ['street_address', 'premise', 'subpremise', 'route', 'intersection']

/**
 * 取得 Maps JavaScript API 的一個函式庫。地圖（@vis.gl/react-google-maps 的 APIProvider）通常已載入 Maps JavaScript API，
 * 此時直接用全域的 importLibrary；還沒載入時才以相同的語言與地區設定自行載入。
 */
function createLibraryLoader<T>(apiKey: string, name: string, loadSelf: () => Promise<T>) {
  let library: Promise<T> | null = null
  return () => {
    if (!library) {
      const globalImport = window.google?.maps?.importLibrary
      if (globalImport) {
        library = globalImport(name) as Promise<T>
      } else {
        setOptions({ key: apiKey, v: 'weekly', language: 'zh-TW', region: 'TW' })
        library = loadSelf()
      }
      // 載入失敗（例如網路斷線）時不快取，下次再試
      library.catch(() => {
        library = null
      })
    }
    return library
  }
}

export function createGoogleAddressSearch({
  apiKey,
}: GoogleAddressSearchConfig): AddressSearchService {
  const key = apiKey?.trim()
  const loadPlaces = key ? createLibraryLoader(key, 'places', () => importLibrary('places')) : null
  const loadGeocoding = key
    ? createLibraryLoader(key, 'geocoding', () => importLibrary('geocoding'))
    : null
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

    async addressAt(location): Promise<string> {
      if (!loadGeocoding) throw new Error('尚未設定 Google Maps 金鑰')
      const { Geocoder } = await loadGeocoding()
      // 查無結果時 geocode 本身就會 reject
      const { results } = await new Geocoder().geocode({
        location,
        language: 'zh-TW',
        region: 'tw',
      })
      const result = results.find(({ types }) =>
        types.some((type) => ADDRESS_RESULT_TYPES.includes(type)),
      )
      if (!result) throw new Error('這個位置沒有地址')
      return result.formatted_address
    },
  }
}
