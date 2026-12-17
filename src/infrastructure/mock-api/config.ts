// 模擬 API 的執行期設定（失敗種類與延遲）：只存在記憶體，重新整理即還原成預設。
// 在瀏覽器裡 MSW 的 handler 跑在頁面主執行緒，與 React 共用這份設定，測試面板改了立即生效。
import {
  DEFAULT_FAILURE_SIMULATION_SETTINGS,
  type FailureSimulation,
  type FailureSimulationSettings,
} from '../../application/failure-simulation'

let settings: FailureSimulationSettings = DEFAULT_FAILURE_SIMULATION_SETTINGS
const listeners = new Set<() => void>()

/** handler 每次收到請求時才讀取，所以設定變更對下一個請求立即生效 */
export function getMockApiSettings(): FailureSimulationSettings {
  return settings
}

export function updateMockApiSettings(patch: Partial<FailureSimulationSettings>) {
  // 換成新物件，讓 useSyncExternalStore 偵測到變更
  settings = { ...settings, ...patch }
  listeners.forEach((listener) => listener())
}

export function resetMockApiSettings() {
  updateMockApiSettings(DEFAULT_FAILURE_SIMULATION_SETTINGS)
}

/** 提供給測試面板的失敗設定介面 */
export const mockApiFailureSimulation: FailureSimulation = {
  getSettings: getMockApiSettings,
  update: updateMockApiSettings,
  subscribe(listener) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}
