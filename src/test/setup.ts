// 每個測試檔執行前的共用設定
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { server } from '../infrastructure/mock-api/node'

// 所有測試都經過模擬 API；沒有對應 handler 的請求直接視為錯誤
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))

afterEach(() => {
  // 未開啟 Vitest 的 globals，需手動在每個測試後卸載畫面
  cleanup()
  server.resetHandlers()
})

afterAll(() => server.close())
