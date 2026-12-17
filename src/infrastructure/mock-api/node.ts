import { setupServer } from 'msw/node'
import { handlers } from './handlers'

// Node 端的模擬 API，只給 Vitest 使用
export const server = setupServer(...handlers)
