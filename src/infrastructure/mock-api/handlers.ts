import { http, HttpResponse } from 'msw/http'

// 模擬 API 的請求處理器；職缺相關的 API 由工單 02 加入
export const handlers = [
  // 佔位用的健康檢查，用來確認模擬 API 已啟動
  http.get('/api/health', () => HttpResponse.json({ status: 'ok' })),
]
