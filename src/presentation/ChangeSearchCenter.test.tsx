import { listedTitles, fakeMap } from '../test/screen'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import {
  fakeAddressSearch,
  missingApiKeyAddressSearch,
  TAIPEI_101_ADDRESS,
} from '../test/fake-address-search'
import { failed, fakeGeolocation, located, slowGeolocation } from '../test/fake-geolocation'
import { dragFakeMapTo } from '../test/fake-map-actions'
import { makeJob, northOf, northOfDefaultLocation, TAIPEI_101 } from '../test/job-fixtures'
import { givenMockJobs } from '../test/mock-api'
import type { AddressSearchService } from '../application/address-search'
import { DEFAULT_LOCATION } from '../domain/coordinates'
import { renderApp } from '../test/render-app'

/** 我的位置在台北車站；台北 101 旁另有一筆職缺（相距約 5.2 公里，預設搜尋範圍外） */
const jobsNearBoth = () =>
  givenMockJobs([
    makeJob({ id: 'a', title: '101 旁的職缺', location: northOf(TAIPEI_101, -0.5) }),
    makeJob({ id: 'b', title: '台北車站旁的職缺', location: northOfDefaultLocation(1) }),
  ])

async function startAtTaipeiStation(options?: Parameters<typeof renderApp>[0]): Promise<UserEvent> {
  jobsNearBoth()
  renderApp(options)
  const user = userEvent.setup()
  await within(fakeMap()).findByText('地圖中心 25.0478,121.5170')
  expect(await listedTitles()).toEqual(['台北車站旁的職缺'])
  return user
}

describe('搜尋此區域', () => {
  it('還沒拖曳地圖時沒有「搜尋此區域」按鈕', async () => {
    await startAtTaipeiStation()

    expect(screen.queryByRole('button', { name: '搜尋此區域' })).not.toBeInTheDocument()
  })

  it('只拖曳地圖而未按下按鈕時，搜尋中心、清單與標記維持不變', async () => {
    const user = await startAtTaipeiStation()

    await dragFakeMapTo(user, TAIPEI_101)

    expect(screen.getByRole('button', { name: '搜尋此區域' })).toBeInTheDocument()
    expect(
      within(fakeMap()).getByText('搜尋範圍圓 圓心 25.0478,121.5170 半徑 5 公里'),
    ).toBeInTheDocument()
    expect(await listedTitles()).toEqual(['台北車站旁的職缺'])
    expect(
      within(fakeMap()).getByRole('button', { name: /標記 台北車站旁的職缺/ }),
    ).toBeInTheDocument()
  })

  it('按下「搜尋此區域」後，搜尋中心換成地圖中心，搜尋範圍圓跟著移動，按鈕消失', async () => {
    const user = await startAtTaipeiStation()
    await dragFakeMapTo(user, TAIPEI_101)

    await user.click(screen.getByRole('button', { name: '搜尋此區域' }))

    expect(
      within(fakeMap()).getByText('搜尋範圍圓 圓心 25.0330,121.5654 半徑 5 公里'),
    ).toBeInTheDocument()
    await waitFor(async () => expect(await listedTitles()).toEqual(['101 旁的職缺']))
    expect(screen.getByText(/地圖中心周邊 5 公里內的職缺/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '搜尋此區域' })).not.toBeInTheDocument()
  })

  it('換到地圖中心後按「回到我的位置」，搜尋中心換回我的位置', async () => {
    const user = await startAtTaipeiStation()
    await dragFakeMapTo(user, TAIPEI_101)
    await user.click(screen.getByRole('button', { name: '搜尋此區域' }))
    await waitFor(async () => expect(await listedTitles()).toEqual(['101 旁的職缺']))

    await user.click(screen.getByRole('button', { name: '回到我的位置' }))

    expect(await within(fakeMap()).findByText('地圖中心 25.0478,121.5170')).toBeInTheDocument()
    await waitFor(async () => expect(await listedTitles()).toEqual(['台北車站旁的職缺']))
    expect(screen.getByText(/我的位置周邊/)).toBeInTheDocument()
  })

  it('拖曳後改按「回到我的位置」，「搜尋此區域」按鈕消失', async () => {
    const user = await startAtTaipeiStation()
    await dragFakeMapTo(user, TAIPEI_101)

    await user.click(screen.getByRole('button', { name: '回到我的位置' }))

    await waitFor(() =>
      expect(screen.queryByRole('button', { name: '搜尋此區域' })).not.toBeInTheDocument(),
    )
  })
})

function addressBox() {
  return screen.getByRole('combobox', { name: '搜尋地址' })
}

async function selectAddress(user: UserEvent, input: string, suggestion: RegExp) {
  await user.type(addressBox(), input)
  await user.click(await screen.findByRole('option', { name: suggestion }))
}

describe('地址搜尋', () => {
  it('輸入時顯示地址建議', async () => {
    const user = await startAtTaipeiStation()

    await user.type(addressBox(), '101')

    const suggestions = await screen.findByRole('listbox', { name: '地址建議' })
    expect(
      within(suggestions)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual([TAIPEI_101_ADDRESS.text])
  })

  it('選取地址後搜尋中心換成該地址，地圖移過去，搜尋範圍圓跟著移動', async () => {
    const user = await startAtTaipeiStation()

    await selectAddress(user, '101', /台北 101/)

    expect(within(fakeMap()).getByText('地圖中心 25.0330,121.5654')).toBeInTheDocument()
    expect(
      within(fakeMap()).getByText('搜尋範圍圓 圓心 25.0330,121.5654 半徑 5 公里'),
    ).toBeInTheDocument()
    await waitFor(async () => expect(await listedTitles()).toEqual(['101 旁的職缺']))
    expect(screen.getByText('台北市信義區信義路五段7號周邊 5 公里內的職缺')).toBeInTheDocument()
    expect(addressBox()).toHaveValue(TAIPEI_101_ADDRESS.address)
    expect(screen.queryByRole('listbox', { name: '地址建議' })).not.toBeInTheDocument()
  })

  it('可以用方向鍵與 Enter 選取地址建議', async () => {
    const user = await startAtTaipeiStation()

    await user.type(addressBox(), '101')
    await screen.findByRole('option', { name: /台北 101/ })
    await user.keyboard('{ArrowDown}{Enter}')

    expect(await within(fakeMap()).findByText('地圖中心 25.0330,121.5654')).toBeInTheDocument()
  })

  it('取得地址建議失敗時顯示可理解的錯誤，頁面其餘功能照常', async () => {
    const user = await startAtTaipeiStation({
      addressSearch: fakeAddressSearch([TAIPEI_101_ADDRESS], { suggestFails: true }),
    })

    await user.type(addressBox(), '101')

    expect(await screen.findByRole('alert')).toHaveTextContent('無法取得地址建議')
    expect(within(fakeMap()).getByText('地圖中心 25.0478,121.5170')).toBeInTheDocument()
    expect(await listedTitles()).toEqual(['台北車站旁的職缺'])
  })

  it('未設定 Google Maps 金鑰時，地址搜尋框停用並說明原因（與取得建議失敗的訊息不同）', async () => {
    await startAtTaipeiStation({ addressSearch: missingApiKeyAddressSearch() })

    expect(addressBox()).toBeDisabled()
    expect(addressBox()).toHaveAccessibleDescription('未設定 Google Maps 金鑰，無法搜尋地址。')
    expect(await listedTitles()).toEqual(['台北車站旁的職缺'])
  })

  it('選取地址後取得座標失敗時顯示錯誤，搜尋中心維持不變', async () => {
    const user = await startAtTaipeiStation({
      addressSearch: fakeAddressSearch([TAIPEI_101_ADDRESS], { resolveFails: true }),
    })

    await selectAddress(user, '101', /台北 101/)

    expect(await screen.findByRole('alert')).toHaveTextContent('無法取得這個地址的位置')
    expect(within(fakeMap()).getByText('地圖中心 25.0478,121.5170')).toBeInTheDocument()
    expect(await listedTitles()).toEqual(['台北車站旁的職缺'])
  })

  it('選取地址後按「回到我的位置」，搜尋中心換回我的位置', async () => {
    const user = await startAtTaipeiStation()
    await selectAddress(user, '101', /台北 101/)
    await waitFor(async () => expect(await listedTitles()).toEqual(['101 旁的職缺']))

    await user.click(screen.getByRole('button', { name: '回到我的位置' }))

    expect(await within(fakeMap()).findByText('地圖中心 25.0478,121.5170')).toBeInTheDocument()
    await waitFor(async () => expect(await listedTitles()).toEqual(['台北車站旁的職缺']))
  })
})

describe('四種搜尋中心來源之間的切換', () => {
  it('預設位置 → 地址 → 地圖中心 → 我的位置，都套用同一個搜尋範圍', async () => {
    // 第一次定位失敗（預設位置），按「回到我的位置」時定位成功（台北 101）
    const user = await startAtTaipeiStation({
      geolocation: fakeGeolocation(failed('denied'), located(TAIPEI_101)),
    })
    expect(screen.getByText('台北車站周邊 5 公里內的職缺')).toBeInTheDocument()
    // 搜尋範圍改成 3 公里，之後每個來源都沿用
    fireEvent.change(screen.getByRole('slider', { name: '搜尋範圍' }), { target: { value: '3' } })

    await selectAddress(user, '101', /台北 101/)
    expect(
      within(fakeMap()).getByText('搜尋範圍圓 圓心 25.0330,121.5654 半徑 3 公里'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('status', { name: '預設位置提示' })).not.toBeInTheDocument()
    await waitFor(async () => expect(await listedTitles()).toEqual(['101 旁的職缺']))

    await dragFakeMapTo(user, northOfDefaultLocation(1))
    await user.click(screen.getByRole('button', { name: '搜尋此區域' }))
    expect(
      within(fakeMap()).getByText('搜尋範圍圓 圓心 25.0568,121.5170 半徑 3 公里'),
    ).toBeInTheDocument()
    expect(screen.getByText('地圖中心周邊 3 公里內的職缺')).toBeInTheDocument()
    await waitFor(async () => expect(await listedTitles()).toEqual(['台北車站旁的職缺']))

    await user.click(screen.getByRole('button', { name: '回到我的位置' }))
    expect(
      await within(fakeMap()).findByText('搜尋範圍圓 圓心 25.0330,121.5654 半徑 3 公里'),
    ).toBeInTheDocument()
    expect(screen.getByText('我的位置周邊 3 公里內的職缺')).toBeInTheDocument()
    await waitFor(async () => expect(await listedTitles()).toEqual(['101 旁的職缺']))
  })
})

describe('定位還沒有結果時', () => {
  it('暫以預設位置查詢，標題說明正在定位', async () => {
    jobsNearBoth()
    renderApp({ geolocation: slowGeolocation().service })

    expect(await listedTitles()).toEqual(['台北車站旁的職缺'])
    expect(screen.getByText('定位中，暫以台北車站周邊 5 公里內的職缺')).toBeInTheDocument()
    expect(within(fakeMap()).getByText('地圖中心 25.0478,121.5170')).toBeInTheDocument()
  })

  it('先選了地址，晚到的定位結果不會把搜尋中心換回我的位置', async () => {
    jobsNearBoth()
    const geolocation = slowGeolocation()
    renderApp({ geolocation: geolocation.service })
    const user = userEvent.setup()
    await listedTitles()

    await selectAddress(user, '101', /台北 101/)
    await act(async () => geolocation.resolve(located(northOfDefaultLocation(1))))

    expect(within(fakeMap()).getByText('地圖中心 25.0330,121.5654')).toBeInTheDocument()
    expect(screen.getByText('台北市信義區信義路五段7號周邊 5 公里內的職缺')).toBeInTheDocument()
    await waitFor(async () => expect(await listedTitles()).toEqual(['101 旁的職缺']))
  })
})

describe('搜尋中心換成其他來源時，地址搜尋框清空', () => {
  it('選取地址後拖曳地圖：按「搜尋此區域」之前框內仍是選取的地址，按下後清空', async () => {
    const user = await startAtTaipeiStation()
    await selectAddress(user, '101', /台北 101/)
    await waitFor(() => expect(addressBox()).toHaveValue(TAIPEI_101_ADDRESS.address))

    await dragFakeMapTo(user, northOf(TAIPEI_101, 1))
    expect(addressBox()).toHaveValue(TAIPEI_101_ADDRESS.address)

    await user.click(screen.getByRole('button', { name: '搜尋此區域' }))
    expect(addressBox()).toHaveValue('')
  })

  it('選取地址後按「回到我的位置」，框清空', async () => {
    const user = await startAtTaipeiStation()
    await selectAddress(user, '101', /台北 101/)
    await waitFor(() => expect(addressBox()).toHaveValue(TAIPEI_101_ADDRESS.address))

    await user.click(screen.getByRole('button', { name: '回到我的位置' }))

    await waitFor(() => expect(addressBox()).toHaveValue(''))
  })

  it('定位失敗改用預設位置時，框一樣清空', async () => {
    const user = await startAtTaipeiStation({
      geolocation: fakeGeolocation(located(DEFAULT_LOCATION), failed('denied')),
    })
    await selectAddress(user, '101', /台北 101/)
    await waitFor(() => expect(addressBox()).toHaveValue(TAIPEI_101_ADDRESS.address))

    await user.click(screen.getByRole('button', { name: '回到我的位置' }))

    expect(await screen.findByRole('status', { name: '預設位置提示' })).toBeInTheDocument()
    expect(addressBox()).toHaveValue('')
  })

  it('打到一半還沒選取的文字也清掉，地址建議關閉', async () => {
    const user = await startAtTaipeiStation()
    await dragFakeMapTo(user, TAIPEI_101)
    await user.type(addressBox(), '101')
    expect(await screen.findByRole('option', { name: /台北 101/ })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '搜尋此區域' }))

    expect(addressBox()).toHaveValue('')
    expect(screen.queryByRole('listbox', { name: '地址建議' })).not.toBeInTheDocument()
  })

  it('進入網頁後定位還沒有結果就開始打字，定位結果回來時不清掉打到一半的文字', async () => {
    jobsNearBoth()
    const geolocation = slowGeolocation()
    renderApp({ geolocation: geolocation.service })
    const user = userEvent.setup()
    await user.type(addressBox(), '信義路')

    await act(async () => geolocation.resolve(located(DEFAULT_LOCATION)))

    expect(addressBox()).toHaveValue('信義路')
  })
})

describe('選取地址後座標還沒回來就換了搜尋中心', () => {
  /** 選取建議後，座標要等測試呼叫 arrive 才回來 */
  function slowResolve() {
    let arrive = () => {}
    const addressSearch: AddressSearchService = {
      ...fakeAddressSearch([TAIPEI_101_ADDRESS]),
      resolve: () =>
        new Promise((resolve) => {
          arrive = () =>
            resolve({ address: TAIPEI_101_ADDRESS.address, location: TAIPEI_101_ADDRESS.location })
        }),
    }
    return { addressSearch, arrive: () => arrive() }
  }

  it('按「搜尋此區域」後，晚到的座標不會把搜尋中心換成那個地址', async () => {
    const slow = slowResolve()
    const user = await startAtTaipeiStation({ addressSearch: slow.addressSearch })
    await dragFakeMapTo(user, northOfDefaultLocation(1))
    await selectAddress(user, '101', /台北 101/)

    await user.click(screen.getByRole('button', { name: '搜尋此區域' }))
    await act(async () => slow.arrive())

    expect(addressBox()).toHaveValue('')
    expect(
      within(fakeMap()).getByText('搜尋範圍圓 圓心 25.0568,121.5170 半徑 5 公里'),
    ).toBeInTheDocument()
    expect(screen.getByText(/地圖中心周邊 5 公里內的職缺/)).toBeInTheDocument()
  })

  it('按「回到我的位置」後，晚到的座標不會把搜尋中心換成那個地址', async () => {
    const slow = slowResolve()
    const user = await startAtTaipeiStation({ addressSearch: slow.addressSearch })
    await selectAddress(user, '101', /台北 101/)

    await user.click(screen.getByRole('button', { name: '回到我的位置' }))
    await act(async () => slow.arrive())

    expect(addressBox()).toHaveValue('')
    expect(screen.getByText(/我的位置周邊 5 公里內的職缺/)).toBeInTheDocument()
  })
})
