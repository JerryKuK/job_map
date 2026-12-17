import { describe, expect, it } from 'vitest'

// 模擬 API 已在 src/test/setup.ts 以 handlers 啟動
describe('模擬 API', () => {
  it('健康檢查回報正常', async () => {
    const response = await fetch(new URL('/api/health', location.origin))

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ status: 'ok' })
  })
})
