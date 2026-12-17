// 地圖顯示的介面：presentation 只依賴這組型別，實際的 Google 地圖實作在 infrastructure，
// 測試時換成假的實作（規格「瀏覽器與 Google 這一側」的接縫）
import type { Coordinates } from '../domain/coordinates'
import type { EmploymentCombination } from '../domain/job'

/** 地圖上的一個職缺標記 */
export interface JobMarker {
  /** 職缺識別碼 */
  readonly id: string
  readonly title: string
  readonly location: Coordinates
  /** 職缺的僱用類型組合：只有正職、只有打工、兩者皆是 */
  readonly kind: EmploymentCombination
  /** 標記顏色；實際色碼由 presentation 的僱用類型對照表依 kind 決定，與圖例一致 */
  readonly color: string
}

/** 地圖元件的輸入 */
export interface MapViewProps {
  /** 搜尋中心：搜尋範圍圓的圓心 */
  readonly center: Coordinates
  /** 我的位置；有值時在地圖上以有別於職缺標記的標示呈現，無法定位時為 null */
  readonly myLocation: Coordinates | null
  /** 搜尋範圍（公里），即搜尋範圍圓的半徑 */
  readonly radiusKm: number
  readonly markers: readonly JobMarker[]
  /** 選取的職缺；它的標記以醒目樣式呈現。地圖要不要移過去由 camera 決定 */
  readonly selectedJobId: string | null
  /** 使用者點了某個職缺標記 */
  readonly onSelectJob: (jobId: string) => void
  /**
   * 使用者拖曳地圖結束，回報當下的地圖中心（供「搜尋此區域」使用）。
   * 只有使用者的拖曳才回報；依 camera 而做的程式移動不回報。
   */
  readonly onUserMoveEnd: (center: Coordinates) => void
  /** 「前往查看」的位置，在該處顯示標示（例如新增後不在搜尋範圍內的職缺）；不改變搜尋中心與搜尋範圍圓 */
  readonly viewedLocation: ViewedLocation | null
  /** 最近一次要地圖移動的指令；seq 改變時移動一次，同一個指令不會重複移動 */
  readonly camera: CameraMove
}

/**
 * 要地圖移動的一次指令；seq 每下一次指令就加一。
 * - searchArea：以搜尋中心為中心，縮放到剛好容納整個搜尋範圍圓
 * - job：移到該職缺的標記並拉近（標記還沒出現就等它出現）
 * - viewedLocation：移到「前往查看」的位置並拉近
 */
export type CameraMove = { readonly seq: number } & (
  | { readonly to: 'searchArea' }
  | { readonly to: 'job'; readonly jobId: string }
  | { readonly to: 'viewedLocation' }
)

/** 一次選取職缺的動作；每次選取都是新的物件，再選同一筆也會再移動一次 */
export interface JobSelection {
  readonly jobId: string
}

/** 查看的位置：按「前往查看」後地圖移過去並標示的職缺位置（見 GLOSSARY.md） */
export interface ViewedLocation {
  readonly location: Coordinates
  /** 標示的名稱（例如職稱） */
  readonly label: string
}

/** 職缺表單中選位置的小地圖：顯示可拖動的圖釘，讓刊登者微調位置 */
export interface LocationPickerProps {
  /** 圖釘位置；換成新的座標時地圖移過去 */
  readonly location: Coordinates
  /** 使用者拖動圖釘結束，回報新的位置 */
  readonly onLocationChange: (location: Coordinates) => void
}
