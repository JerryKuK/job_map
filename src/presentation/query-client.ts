import { QueryClient } from '@tanstack/react-query'

/** 建立全域 QueryClient；不自動重試，逾時等失敗才能在 8 秒後立刻呈現（工單 13） */
export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
}
