// 專案使用的環境變數型別；實際值放在不進版控的 .env.local，範例見 .env.example
interface ImportMetaEnv {
  readonly VITE_GOOGLE_MAPS_API_KEY?: string
  /** 未設定時使用示範 Map ID（DEMO_MAP_ID） */
  readonly VITE_GOOGLE_MAPS_MAP_ID?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
