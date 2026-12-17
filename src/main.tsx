// 組裝點（composition root）：唯一可以同時引用 infrastructure 與 presentation 的檔案
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './presentation/App'

// 先等模擬 API 就緒再渲染，避免第一批請求在 Service Worker 啟動前送出；
// 以動態載入把 MSW 拆成獨立的 chunk
const { startMockApi } = await import('./infrastructure/mock-api/browser')
await startMockApi()

const rootElement = document.getElementById('root')
if (!rootElement) {
  throw new Error('找不到 #root 元素')
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
