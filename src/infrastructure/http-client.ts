import axios from 'axios'

/** 請求逾時：8 秒（規格固定，不為測試縮短預設值） */
export const DEFAULT_TIMEOUT_MS = 8000

/** 建立呼叫（模擬）API 的 Axios 實例；一律用同源相對路徑，MSW 與 jsdom 才能正常攔截 */
export function createHttpClient(options: { timeoutMs?: number } = {}) {
  return axios.create({
    baseURL: '/api',
    timeout: options.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    // 逾時改用 ETIMEDOUT，方便日後與其他中止情況區分
    transitional: { clarifyTimeoutError: true },
  })
}
