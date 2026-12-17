// 地址搜尋框當作表單欄位重用（新增、編輯職缺）時的行為
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { ResolvedAddress } from '../../application/address-search'
import { fakeAddressSearch, TAIPEI_101_ADDRESS } from '../../test/fake-address-search'
import { fakeGeolocation, located } from '../../test/fake-geolocation'
import { FakeLocationPicker } from '../../test/fake-location-picker'
import { FakeMapView } from '../../test/fake-map-view'
import { BrowserServicesContext } from '../browser-services'
import { AddressSearchBox, type AddressSearchBoxProps } from './AddressSearchBox'

function renderInForm(props: Partial<AddressSearchBoxProps> = {}) {
  const onSelect = vi.fn<(address: ResolvedAddress) => void>()
  const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault())
  render(
    <BrowserServicesContext.Provider
      value={{
        MapView: FakeMapView,
        LocationPicker: FakeLocationPicker,
        geolocation: fakeGeolocation(located(TAIPEI_101_ADDRESS.location)),
        addressSearch: fakeAddressSearch([TAIPEI_101_ADDRESS]),
      }}
    >
      <form onSubmit={onSubmit}>
        <AddressSearchBox label="地址" onSelect={onSelect} {...props} />
      </form>
    </BrowserServicesContext.Provider>,
  )
  return { onSelect, onSubmit, user: userEvent.setup() }
}

describe('地址搜尋框（可重用元件）', () => {
  it('顯示欄位名稱，選取建議後回傳格式化地址與座標，輸入框填入該地址', async () => {
    const { onSelect, user } = renderInForm()
    const input = screen.getByRole('combobox', { name: '地址' })
    expect(screen.getByText('地址')).toBeVisible()

    await user.type(input, '101')
    await user.click(await screen.findByRole('option', { name: /台北 101/ }))

    expect(onSelect).toHaveBeenCalledWith({
      address: TAIPEI_101_ADDRESS.address,
      location: TAIPEI_101_ADDRESS.location,
    })
    expect(input).toHaveValue(TAIPEI_101_ADDRESS.address)
  })

  it('在表單中以 Enter 選取建議時不會送出表單', async () => {
    const { onSelect, onSubmit, user } = renderInForm()

    await user.type(screen.getByRole('combobox', { name: '地址' }), '101')
    await screen.findByRole('option', { name: /台北 101/ })
    await user.keyboard('{ArrowDown}{Enter}')

    await vi.waitFor(() => expect(onSelect).toHaveBeenCalled())
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('編輯時帶入原本的地址，並可標示為驗證錯誤', () => {
    renderInForm({ defaultValue: '原本的地址', invalid: true, describedBy: 'address-error' })

    const input = screen.getByRole('combobox', { name: '地址' })
    expect(input).toHaveValue('原本的地址')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAttribute('aria-describedby', 'address-error')
  })

  it('沒有符合的地址時提示找不到', async () => {
    const { user } = renderInForm()

    await user.type(screen.getByRole('combobox', { name: '地址' }), '不存在的地方')

    expect(await screen.findByText('找不到符合的地址')).toBeInTheDocument()
  })
})
