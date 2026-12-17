import { failureMessage } from './failure-message'

interface LoadErrorStateProps {
  readonly error: unknown
  readonly onRetry: () => void
  /** 重試中停用按鈕，避免重複送出 */
  readonly retrying?: boolean
}

/** 讀取失敗時共用的錯誤畫面：依失敗種類顯示中文訊息，並提供「重試」 */
export function LoadErrorState({ error, onRetry, retrying = false }: LoadErrorStateProps) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-red-200 bg-red-50 p-6 text-center text-red-800"
    >
      <p className="font-semibold">無法載入職缺</p>
      <p className="mt-1 text-sm">{failureMessage(error)}</p>
      <button
        type="button"
        onClick={onRetry}
        disabled={retrying}
        className="mt-4 rounded-md bg-red-700 px-4 py-1.5 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-50"
      >
        {retrying ? '重試中…' : '重試'}
      </button>
    </div>
  )
}
