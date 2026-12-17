// 模擬 API 的執行期設定：只存在記憶體，重新整理即還原成預設
// （工單 13 的測試面板會在這裡加入失敗種類與調整延遲的介面）

export const DEFAULT_MOCK_DELAY_MS = 300

export const mockApiConfig = {
  /** 每個請求回應前的延遲毫秒數 */
  delayMs: DEFAULT_MOCK_DELAY_MS,
}

export function resetMockApiConfig() {
  mockApiConfig.delayMs = DEFAULT_MOCK_DELAY_MS
}
