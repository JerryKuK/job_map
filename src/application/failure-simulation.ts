// 模擬 API 的失敗設定：測試面板透過這個介面手動製造各種失敗（實作在 infrastructure 的模擬 API）

/** 「讀取」（GET 請求）的回應方式；只有讀取可以回應格式不符的資料 */
export const READ_FAILURE_MODES = [
  'normal',
  'serverError',
  'offline',
  'timeout',
  'malformed',
] as const
export type ReadFailureMode = (typeof READ_FAILURE_MODES)[number]

/** 「寫入」（POST／PUT／DELETE 與重設資料）的回應方式 */
export const WRITE_FAILURE_MODES = ['normal', 'serverError', 'offline', 'timeout'] as const
export type WriteFailureMode = (typeof WRITE_FAILURE_MODES)[number]

export const DEFAULT_MOCK_DELAY_MS = 300

export interface FailureSimulationSettings {
  readonly read: ReadFailureMode
  readonly write: WriteFailureMode
  /** 每個請求回應前的延遲毫秒數 */
  readonly delayMs: number
}

export const DEFAULT_FAILURE_SIMULATION_SETTINGS: FailureSimulationSettings = {
  read: 'normal',
  write: 'normal',
  delayMs: DEFAULT_MOCK_DELAY_MS,
}

export interface FailureSimulation {
  /** 目前的設定；沒有變更時回傳同一個物件，可直接給 useSyncExternalStore 使用 */
  getSettings(): FailureSimulationSettings
  update(patch: Partial<FailureSimulationSettings>): void
  /** 設定變更時通知；回傳取消訂閱的函式 */
  subscribe(listener: () => void): () => void
}

/** 是否有任一失敗設定生效中（延遲不算失敗） */
export function isSimulatingFailure(settings: FailureSimulationSettings): boolean {
  return settings.read !== 'normal' || settings.write !== 'normal'
}
