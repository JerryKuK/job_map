// 地圖顯示的介面：presentation 只依賴這組型別，實際的 Google 地圖實作在 infrastructure，
// 測試時換成假的實作（規格「瀏覽器與 Google 這一側」的接縫）
import type { Coordinates } from '../domain/coordinates'

/** 標記代表的僱用類型組合：純正職、純打工、兩者皆是 */
export type MarkerKind = 'fullTime' | 'partTime' | 'both'

/** 地圖上的一個職缺標記 */
export interface JobMarker {
  /** 職缺識別碼 */
  readonly id: string
  readonly title: string
  readonly location: Coordinates
  readonly kind: MarkerKind
  /** 標記顏色（CSS 色碼），由 presentation 依 kind 決定，與圖例一致 */
  readonly color: string
}

/**
 * 地圖元件的輸入。
 *
 * 後續工單預計擴充（此刻尚未實作，不先加空的屬性）：
 * - 工單 06：我的位置的標示（例如 myLocation?: Coordinates）
 * - 工單 07：使用者拖曳結束時回報地圖中心（例如 onUserMoveEnd?: (center) => void），
 *   供「搜尋此區域」使用；選取地址後的移動沿用「center 改變即移過去」的行為
 */
export interface MapViewProps {
  /** 搜尋中心：地圖以它為中心，並以它為圓心畫出搜尋範圍圓；改變時地圖移過去 */
  readonly center: Coordinates
  /** 搜尋範圍（公里），即搜尋範圍圓的半徑 */
  readonly radiusKm: number
  readonly markers: readonly JobMarker[]
  /** 目前選取的職缺；改變時地圖移到該標記（必要時拉近以拆開聚合） */
  readonly selectedJobId: string | null
  /** 使用者點了某個職缺標記 */
  readonly onSelectJob: (jobId: string) => void
}
