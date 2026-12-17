import { useEffect, useMemo, useRef } from 'react'

/**
 * 只採用最後一次請求的結果：較早送出、較晚回來的結果直接忽略。
 * 元件卸載後，還沒回來的請求也一併失效（例如以 key 重建的地址搜尋框，舊框的結果不該再生效）。
 */
export function useLatestRequest() {
  const latest = useRef(0)
  useEffect(
    () => () => {
      latest.current += 1
    },
    [],
  )
  return useMemo(
    () => ({
      /** 開始一次新的請求；回傳的函式用來在結果回來時確認它仍是最後一次 */
      start(): () => boolean {
        const request = ++latest.current
        return () => request === latest.current
      },
      /** 讓還沒回來的請求全部失效 */
      cancel() {
        latest.current += 1
      },
    }),
    [],
  )
}
