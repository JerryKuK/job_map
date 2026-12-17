// 在假地圖上模擬使用者操作（與 FakeMapView 分開：元件檔只匯出元件）
import { screen, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import type { Coordinates } from '../domain/coordinates'

/** 在假地圖上模擬使用者把地圖拖曳到以 center 為中心 */
export async function dragFakeMapTo(user: UserEvent, center: Coordinates) {
  const map = screen.getByRole('region', { name: '假地圖' })
  const input = within(map).getByRole('textbox', { name: '拖曳目標' })
  await user.clear(input)
  await user.type(input, `${center.lat},${center.lng}`)
  await user.click(within(map).getByRole('button', { name: '拖曳地圖' }))
}

/** 在假選位置地圖上模擬使用者把圖釘拖到 location */
export async function dragFakePinTo(user: UserEvent, location: Coordinates) {
  const picker = screen.getByRole('region', { name: '假選位置地圖' })
  const input = within(picker).getByRole('textbox', { name: '圖釘目標' })
  await user.clear(input)
  await user.type(input, `${location.lat},${location.lng}`)
  await user.click(within(picker).getByRole('button', { name: '拖動圖釘' }))
}
