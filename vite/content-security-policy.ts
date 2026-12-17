// 內容安全政策（CSP）：限制網頁能載入與連線的來源，作為 XSS 的第二道防線。
// 來源清單以 Google 的 Maps JavaScript API CSP 指引（allowlist 寫法）為底：
// https://developers.google.com/maps/documentation/javascript/content-security-policy
import type { Plugin } from 'vite'

const SELF = "'self'"

/**
 * 與 Google 範例的差異：
 * - script-src 拿掉 'unsafe-inline' 與 'unsafe-eval'：本專案沒有行內指令碼，留著等於沒有防護
 * - script-src 不用 *.googleapis.com 這類萬用網域，只列地圖實際載入指令碼的主機：
 *   萬用網域涵蓋任何人都能上傳檔案的服務（例如 storage.googleapis.com），XSS 仍可從那裡載入指令碼。
 *   代價：Google 若改從別的主機提供地圖指令碼，地圖會載不出來，屆時要在這裡補上
 * - worker-src 加上 'self'：模擬 API 的 Service Worker（mockServiceWorker.js）是同源檔案
 * - style-src 保留 'unsafe-inline'：Google 地圖與 React 的 style 屬性都會寫入行內樣式
 */
const DIRECTIVES: Readonly<Record<string, readonly string[]>> = {
  'default-src': [SELF],
  'script-src': [SELF, 'https://maps.googleapis.com', 'https://maps.gstatic.com'],
  'img-src': [
    SELF,
    'https://*.googleapis.com',
    'https://*.gstatic.com',
    '*.google.com',
    '*.googleusercontent.com',
    'data:',
  ],
  'frame-src': ['*.google.com'],
  'connect-src': [
    SELF,
    'https://*.googleapis.com',
    '*.google.com',
    'https://*.gstatic.com',
    'data:',
    'blob:',
  ],
  'font-src': ['https://fonts.gstatic.com'],
  'style-src': [SELF, "'unsafe-inline'", 'https://fonts.googleapis.com'],
  'worker-src': [SELF, 'blob:'],
  'object-src': ["'none'"],
  'base-uri': [SELF],
  'form-action': [SELF],
}

const CHARSET_META = /<meta\s+charset=[^>]*>/i

/**
 * 在 HTML 中加入帶有 CSP 的 meta 標籤，緊接在 `<meta charset>` 之後：
 * 要早於其他資源才管得到它們，但不能排在 charset 前面 —— 瀏覽器只在開頭 1024 位元組內找編碼宣告，
 * 政策字串一長就會把它擠出去。
 */
export function injectContentSecurityPolicy(html: string): string {
  if (!CHARSET_META.test(html)) {
    throw new Error('index.html 找不到 <meta charset>，無法決定 CSP 的插入位置')
  }
  const policy = Object.entries(DIRECTIVES)
    .map(([name, sources]) => `${name} ${sources.join(' ')}`)
    .join('; ')
  // 政策內容只有單引號，放在雙引號的屬性值裡不需跳脫
  const meta = `<meta http-equiv="Content-Security-Policy" content="${policy}" />`
  return html.replace(CHARSET_META, (charset) => `${charset}\n    ${meta}`)
}

/**
 * 打包時把 CSP 注入 index.html。
 * 只在打包時套用：開發伺服器靠行內指令碼做熱更新（React Fast Refresh），套上這份政策會整頁壞掉；
 * 所以改動來源清單後，要用打包版（pnpm build 後 pnpm preview）在瀏覽器確認沒有違規。
 * 用 meta 標籤是因為靜態網站沒有自己的伺服器可設標頭；frame-ancestors 等指令在 meta 中無效，
 * 需要時要由部署的主機以 HTTP 標頭設定。
 */
export function contentSecurityPolicy(): Plugin {
  return {
    name: 'jobmap:content-security-policy',
    apply: 'build',
    transformIndexHtml: { order: 'post', handler: (html) => injectContentSecurityPolicy(html) },
  }
}
