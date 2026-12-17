import { describe, expect, it } from 'vitest'
import { injectContentSecurityPolicy } from './content-security-policy.ts'

const PAGE = `<!doctype html>
<html lang="zh-Hant-TW">
  <head>
    <meta charset="UTF-8" />
    <title>JobMap</title>
    <script type="module" src="/assets/index.js"></script>
    <link rel="stylesheet" href="/assets/index.css" />
  </head>
  <body><div id="root"></div></body>
</html>`

const CSP_META = /<meta http-equiv="Content-Security-Policy" content="([^"]*)" \/>/

/** 取出注入後的政策，拆成「指令 → 來源清單」 */
function directivesOf(html: string): Record<string, string[]> {
  const policy = CSP_META.exec(html)?.[1] ?? ''
  return Object.fromEntries(
    policy
      .split(';')
      .map((directive) => directive.trim().split(/\s+/))
      .filter(([name]) => name)
      .map(([name, ...sources]) => [name, sources]),
  )
}

describe('內容安全政策（CSP）', () => {
  const html = injectContentSecurityPolicy(PAGE)
  const directives = directivesOf(html)

  it('緊接在編碼宣告之後、早於指令碼與樣式，其餘內容不變', () => {
    const position = (text: string) => html.indexOf(text)

    expect(position('<meta charset="UTF-8" />')).toBeLessThan(100)
    expect(position('<meta charset')).toBeLessThan(position('<meta http-equiv'))
    expect(position('<meta http-equiv')).toBeLessThan(position('<script'))
    expect(position('<meta http-equiv')).toBeLessThan(position('<link'))
    expect(html.replace(CSP_META, '').replace(/\n\s*\n/, '\n')).toBe(PAGE)
  })

  it('頁面沒有編碼宣告時直接失敗，不產生沒有 CSP 的頁面', () => {
    expect(() => injectContentSecurityPolicy('<html><head></head></html>')).toThrow(/charset/)
  })

  it('未列出的資源種類只允許同源，並禁止外掛內容、改寫基底網址與把表單送到別處', () => {
    expect(directives['default-src']).toEqual(["'self'"])
    expect(directives['object-src']).toEqual(["'none'"])
    expect(directives['base-uri']).toEqual(["'self'"])
    expect(directives['form-action']).toEqual(["'self'"])
  })

  it('指令碼只允許同源與 Google 地圖的主機，不允許行內指令碼、eval 與萬用網域', () => {
    expect(directives['script-src']).toEqual([
      "'self'",
      'https://maps.googleapis.com',
      'https://maps.gstatic.com',
    ])
  })

  it('允許同源的 Service Worker（模擬 API）與連往 Google 地圖的請求', () => {
    expect(directives['worker-src']).toContain("'self'")
    expect(directives['connect-src']).toEqual(
      expect.arrayContaining(["'self'", 'https://*.googleapis.com']),
    )
  })
})
