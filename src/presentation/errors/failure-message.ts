import {
  JobNotFoundError,
  MalformedResponseError,
  RequestFailedError,
} from '../../application/errors'

/** 四種失敗各自對應的固定中文訊息 */
export const FAILURE_MESSAGES = {
  serverError: '伺服器發生錯誤，請稍後再試',
  offline: '無法連線，請檢查網路',
  timeout: '連線逾時，請再試一次',
  malformed: '資料格式不正確',
} as const

/**
 * 把任何請求（讀取、新增、編輯、刪除、重設資料）拋出的錯誤轉成給使用者看的中文訊息。
 * 找不到職缺沿用它自己的說明；無法辨識的錯誤視為伺服器錯誤。
 */
export function failureMessage(error: unknown): string {
  if (error instanceof JobNotFoundError) return error.message
  if (error instanceof MalformedResponseError) return FAILURE_MESSAGES.malformed
  if (error instanceof RequestFailedError) return FAILURE_MESSAGES[error.kind]
  return FAILURE_MESSAGES.serverError
}
