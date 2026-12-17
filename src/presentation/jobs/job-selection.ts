/**
 * 一次選取職缺的動作（見 GLOSSARY.md 的「選取的職缺」）。
 * 每次選取都是新的物件，再選同一筆也會讓清單捲過去、地圖再移動一次。
 */
export interface JobSelection {
  readonly jobId: string
}
