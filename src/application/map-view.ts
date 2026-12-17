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
  /**
   * 搜尋中心：地圖以它為中心，並以它為圓心畫出搜尋範圍圓。
   * 每次換成新的物件就移過去（即使座標相同，例如使用者拖曳地圖後按「回到我的位置」）。
   */
  readonly center: Coordinates
  /** 我的位置；有值時在地圖上以有別於職缺標記的標示呈現，無法定位時為 null */
  readonly myLocation: Coordinates | null
  /** 搜尋範圍（公里），即搜尋範圍圓的半徑 */
  readonly radiusKm: number
  readonly markers: readonly JobMarker[]
  /**
   * 目前選取的職缺；每次換成新的物件就把地圖移到該標記（必要時拉近以拆開聚合），
   * 即使是同一筆（例如拖走地圖後再點一次清單）
   */
  readonly selectedJob: JobSelection | null
  /** 使用者點了某個職缺標記 */
  readonly onSelectJob: (jobId: string) => void
  /**
   * 使用者拖曳地圖結束，回報當下的地圖中心（供「搜尋此區域」使用）。
   * 只有使用者的拖曳才回報；依 center 或選取職缺而做的程式移動不回報。
   */
  readonly onUserMoveEnd: (center: Coordinates) => void
  /**
   * 要地圖移過去查看的位置（例如新增後不在搜尋範圍內的職缺），會在該處顯示標示；
   * 不改變搜尋中心與搜尋範圍圓。每次換成新的物件就移過去。
   */
  readonly focus?: MapFocus | null
}

/** 一次選取職缺的動作；每次選取都是新的物件 */
export interface JobSelection {
  readonly jobId: string
}

/** 地圖移過去查看的位置 */
export interface MapFocus {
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
