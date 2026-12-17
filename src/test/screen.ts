// 用領域詞讀取畫面：清單上的職缺、假地圖、存檔後提示。測試不必知道這些東西在 DOM 裡長什麼樣子
import { screen, within } from '@testing-library/react'

/** 職缺清單上目前的職稱，依清單順序；等清單出現才讀 */
export async function listedTitles(): Promise<string[]> {
  const list = await screen.findByRole('list', { name: '職缺清單' })
  return within(list)
    .queryAllByRole('listitem')
    .map((item) => within(item).getByRole('heading').textContent ?? '')
}

/** 取代 Google 地圖的假地圖（見 fake-map-view.tsx） */
export function fakeMap(): HTMLElement {
  return screen.getByRole('region', { name: '假地圖' })
}

/** 假地圖到目前為止移到搜尋範圍（以搜尋中心為中心、容納整個搜尋範圍圓）的次數 */
export function fakeMapSearchAreaFits(): number {
  const text = within(fakeMap()).getByText(/^移到搜尋範圍 \d+ 次$/).textContent ?? ''
  return Number(/\d+/.exec(text)?.[0])
}

/** 等指定文字的存檔後提示出現，回傳整個提示（含「前往查看」與關閉按鈕） */
export function savedJobNotice(message: string): Promise<HTMLElement> {
  return screen.findByRole('status', { name: message })
}
