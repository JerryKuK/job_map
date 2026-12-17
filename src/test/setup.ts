// 每個測試檔執行前的共用設定
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest'
import { resetMockApiSettings, updateMockApiSettings } from '../infrastructure/mock-api/config'
import { server } from '../infrastructure/mock-api/node'

// jsdom 沒有實作 scrollIntoView（清單捲到選取的職缺時會呼叫），補上空實作
Element.prototype.scrollIntoView ??= function () {}

// 所有測試都經過模擬 API；沒有對應 handler 的請求直接視為錯誤
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))

beforeEach(() => {
  // 測試不必等模擬延遲；需要延遲的測試自行調整
  updateMockApiSettings({ delayMs: 0 })
})

afterEach(() => {
  // 未開啟 Vitest 的 globals，需手動在每個測試後卸載畫面
  cleanup()
  // 搜尋偏好與模擬 API 的職缺都存在 localStorage，清空後職缺回到初始資料
  localStorage.clear()
  server.resetHandlers()
  // 失敗設定與延遲還原成預設，相當於重新整理
  resetMockApiSettings()
})

afterAll(() => server.close())
