// 資料存取可能拋出的應用層錯誤

/** API 回應的資料格式不符預期（Zod 驗證失敗） */
export class MalformedResponseError extends Error {
  constructor(options?: { cause?: unknown }) {
    super('回應資料格式不正確', options)
    this.name = 'MalformedResponseError'
  }
}

/** 要讀取或操作的職缺不存在（API 回應 404） */
export class JobNotFoundError extends Error {
  constructor(options?: { cause?: unknown }) {
    super('找不到這筆職缺，可能已被刪除', options)
    this.name = 'JobNotFoundError'
  }
}
