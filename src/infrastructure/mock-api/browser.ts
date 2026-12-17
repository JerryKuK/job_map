import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'

// 瀏覽器端的模擬 API；本專案沒有真後端，開發與正式打包都會啟動
const worker = setupWorker(...handlers)

export function startMockApi() {
  return worker.start({
    // 依 Vite 的 base 路徑尋找 Service Worker 腳本，部署在子路徑時也能運作
    serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
    // 非 API 的請求（例如 Google 地圖）直接放行，不顯示警告
    onUnhandledFrame: 'bypass',
    quiet: import.meta.env.PROD,
  })
}
