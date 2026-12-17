import { listedTitles, fakeMap, savedJobNotice } from '../../test/screen'
import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { givenStorageFull } from '../../test/browser-storage'
import {
  fakeAddressSearch,
  missingApiKeyAddressSearch,
  TAIPEI_STATION_ADDRESS,
} from '../../test/fake-address-search'
import { dragFakePinTo } from '../../test/fake-map-actions'
import { expectFocusTrappedIn } from '../../test/focus'
import { makeJob, northOfDefaultLocation } from '../../test/job-fixtures'
import { givenMockJobs, givenSearchApiUsesRadius, givenWriteFailure } from '../../test/mock-api'
import { renderApp } from '../../test/render-app'

async function openCreateForm(user: UserEvent) {
  // 等第一次查詢完成，避免與新增後的重新查詢交錯
  await screen.findByRole('tab', { name: /全部/ })
  await waitFor(() => expect(screen.queryByText(/載入中/)).not.toBeInTheDocument())
  await user.click(screen.getByRole('button', { name: '新增職缺' }))
  return screen.getByRole('dialog', { name: '新增職缺' })
}

const addressBox = (form: HTMLElement) => within(form).getByRole('combobox', { name: '地址' })

/** 以地址搜尋框選取地址 */
async function selectAddress(user: UserEvent, form: HTMLElement, typed: string) {
  await user.type(within(form).getByRole('combobox', { name: '地址' }), typed)
  await user.click(await within(form).findByRole('option', { name: new RegExp(typed) }))
}

/** 填好一筆有效的打工職缺（地址為台北車站） */
async function fillValidPartTimeJob(user: UserEvent, form: HTMLElement) {
  await user.type(within(form).getByRole('textbox', { name: '職稱' }), '咖啡師')
  await user.type(within(form).getByRole('textbox', { name: '公司名稱' }), '晨光咖啡')
  await user.click(within(form).getByRole('checkbox', { name: '打工' }))
  await user.type(within(form).getByRole('textbox', { name: '時薪最低' }), '190')
  await user.type(within(form).getByRole('textbox', { name: '時薪最高' }), '230')
  await selectAddress(user, form, '台北車站')
  await user.type(within(form).getByRole('textbox', { name: '描述' }), '負責沖煮咖啡')
}

describe('新增職缺', () => {
  it('按 Esc 不會關閉表單（避免誤觸丟掉輸入）', async () => {
    const user = userEvent.setup()
    renderApp()

    const form = await openCreateForm(user)
    await user.type(within(form).getByRole('textbox', { name: '職稱' }), '咖啡師')
    await user.keyboard('{Escape}')

    expect(screen.getByRole('dialog', { name: '新增職缺' })).toBeInTheDocument()
    expect(within(form).getByRole('textbox', { name: '職稱' })).toHaveValue('咖啡師')
  })

  it('焦點鎖在表單內：Tab 與 Shift+Tab 不會移到背景', async () => {
    const user = userEvent.setup()
    givenMockJobs([])
    renderApp()

    const form = await openCreateForm(user)
    await fillValidPartTimeJob(user, form)

    await expectFocusTrappedIn(user, form)
  })

  it('填好表單送出後關閉表單，重新查詢的清單與地圖出現新職缺', async () => {
    const user = userEvent.setup()
    givenMockJobs([makeJob({ id: 'a', title: '既有職缺', location: northOfDefaultLocation(2) })])
    renderApp()

    const form = await openCreateForm(user)
    await fillValidPartTimeJob(user, form)
    await user.click(within(form).getByRole('button', { name: '新增' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(await listedTitles()).toEqual(['咖啡師', '既有職缺'])
    const map = fakeMap()
    expect(within(map).getByRole('button', { name: '標記 咖啡師（打工）' })).toBeInTheDocument()
  })

  it('新增的職缺在詳情中顯示填寫的內容與 API 產生的刊登時間', async () => {
    const user = userEvent.setup()
    givenMockJobs([])
    renderApp()

    const form = await openCreateForm(user)
    await fillValidPartTimeJob(user, form)
    await user.click(within(form).getByRole('button', { name: '新增' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    const list = await screen.findByRole('list', { name: '職缺清單' })
    await user.click(within(list).getByRole('button', { name: /咖啡師/ }))

    const detail = await screen.findByRole('dialog', { name: '咖啡師' })
    expect(within(detail).getByText('晨光咖啡')).toBeInTheDocument()
    expect(within(detail).getByText('時薪 190–230 元')).toBeInTheDocument()
    expect(within(detail).getByText(TAIPEI_STATION_ADDRESS.address)).toBeInTheDocument()
    expect(within(detail).getByText('負責沖煮咖啡')).toBeInTheDocument()
    expect(within(detail).getByText(/^\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}$/)).toBeInTheDocument()
  })

  it('勾選正職與打工時兩組薪資都要填，存檔後兩組都保留', async () => {
    const user = userEvent.setup()
    givenMockJobs([])
    renderApp()

    const form = await openCreateForm(user)
    await fillValidPartTimeJob(user, form)
    await user.click(within(form).getByRole('checkbox', { name: '正職' }))
    await user.click(within(form).getByRole('button', { name: '新增' }))

    expect(within(form).getByRole('textbox', { name: '月薪最低' })).toHaveAccessibleDescription(
      '請填寫最低月薪',
    )
    await user.type(within(form).getByRole('textbox', { name: '月薪最低' }), '32000')
    await user.type(within(form).getByRole('textbox', { name: '月薪最高' }), '40000')
    await user.click(within(form).getByRole('button', { name: '新增' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    const map = fakeMap()
    expect(within(map).getByRole('button', { name: '標記 咖啡師（兩者皆是）' })).toBeInTheDocument()
  })

  it('選取地址後帶入座標；拖動圖釘微調位置後，地址換成圖釘新位置的地址', async () => {
    const user = userEvent.setup()
    givenMockJobs([])
    renderApp()

    const form = await openCreateForm(user)
    await fillValidPartTimeJob(user, form)
    const picker = within(form).getByRole('region', { name: '假選位置地圖' })
    expect(picker).toHaveTextContent('圖釘位置 25.0478,121.5170')
    expect(addressBox(form)).toHaveValue(TAIPEI_STATION_ADDRESS.address)

    await dragFakePinTo(user, northOfDefaultLocation(1))

    expect(picker).toHaveTextContent('圖釘位置 25.0568,121.5170')
    await waitFor(() => expect(addressBox(form)).toHaveValue('假地址 25.0568,121.5170'))
  })

  it('取消後不新增職缺', async () => {
    const user = userEvent.setup()
    givenMockJobs([makeJob({ id: 'a', title: '既有職缺', location: northOfDefaultLocation(2) })])
    renderApp()

    const form = await openCreateForm(user)
    await fillValidPartTimeJob(user, form)
    await user.click(within(form).getByRole('button', { name: '取消' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(await listedTitles()).toEqual(['既有職缺'])
  })
})

describe('拖動圖釘後反查地址', () => {
  /** 反查要等測試呼叫 resolve 或 reject 才回來；依拖動的先後順序記錄 */
  function slowAddressAt() {
    const lookups: { resolve: (address: string) => void; reject: () => void }[] = []
    return {
      lookups,
      addressAt: () =>
        new Promise<string>((resolve, reject) => {
          lookups.push({ resolve, reject: () => reject(new Error('假的反查失敗')) })
        }),
    }
  }

  async function formWithStationSelected(addressAt: () => Promise<string>) {
    const user = userEvent.setup()
    givenMockJobs([])
    renderApp({ addressSearch: fakeAddressSearch([TAIPEI_STATION_ADDRESS], { addressAt }) })
    const form = await openCreateForm(user)
    await fillValidPartTimeJob(user, form)
    return { user, form, picker: within(form).getByRole('region', { name: '假選位置地圖' }) }
  }

  it('反查不到地址時，圖釘彈回拖之前的位置，地址不變並顯示錯誤，仍可存檔', async () => {
    const { user, form, picker } = await formWithStationSelected(() =>
      Promise.reject(new Error('這個位置沒有地址')),
    )

    await dragFakePinTo(user, northOfDefaultLocation(1))

    expect(await within(form).findByRole('alert')).toHaveTextContent(
      '無法取得這個位置的地址，請再試一次',
    )
    expect(picker).toHaveTextContent('圖釘位置 25.0478,121.5170')
    expect(addressBox(form)).toHaveValue(TAIPEI_STATION_ADDRESS.address)

    await user.click(within(form).getByRole('button', { name: '新增' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    const list = await screen.findByRole('list', { name: '職缺清單' })
    await user.click(within(list).getByRole('button', { name: /咖啡師/ }))
    const detail = await screen.findByRole('dialog', { name: '咖啡師' })
    expect(within(detail).getByText(TAIPEI_STATION_ADDRESS.address)).toBeInTheDocument()
    expect(fakeMap()).toHaveTextContent('25.0478,121.5170')
  })

  it('失敗後再拖一次成功，錯誤消失', async () => {
    let fails = true
    const { user, form } = await formWithStationSelected(async () => {
      if (fails) throw new Error('假的反查失敗')
      return '新的地址'
    })
    await dragFakePinTo(user, northOfDefaultLocation(1))
    await within(form).findByRole('alert')

    fails = false
    await dragFakePinTo(user, northOfDefaultLocation(1))

    await waitFor(() => expect(addressBox(form)).toHaveValue('新的地址'))
    expect(within(form).queryByRole('alert')).not.toBeInTheDocument()
  })

  it('反查還沒回來時不能存檔，地址框標示為忙碌中；回來後恢復', async () => {
    const slow = slowAddressAt()
    const { user, form, picker } = await formWithStationSelected(slow.addressAt)

    await dragFakePinTo(user, northOfDefaultLocation(1))

    expect(within(form).getByRole('button', { name: '新增' })).toBeDisabled()
    expect(addressBox(form)).toHaveAttribute('aria-busy', 'true')
    expect(picker).toHaveTextContent('圖釘位置 25.0568,121.5170')

    await act(async () => slow.lookups[0].resolve('新的地址'))

    expect(addressBox(form)).toHaveValue('新的地址')
    expect(addressBox(form)).toHaveAttribute('aria-busy', 'false')
    expect(within(form).getByRole('button', { name: '新增' })).toBeEnabled()
  })

  it('連續拖動時只採用最後一次的結果，較早的結果晚到也不會蓋掉', async () => {
    const slow = slowAddressAt()
    const { user, form, picker } = await formWithStationSelected(slow.addressAt)
    await dragFakePinTo(user, northOfDefaultLocation(1))
    await dragFakePinTo(user, northOfDefaultLocation(2))

    await act(async () => slow.lookups[1].resolve('第二次的地址'))
    await act(async () => slow.lookups[0].resolve('第一次的地址'))

    expect(addressBox(form)).toHaveValue('第二次的地址')
    expect(picker).toHaveTextContent('圖釘位置 25.0658,121.5170')
  })

  it('反查還沒回來就重新選取地址，晚到的反查結果不會蓋掉選取的地址', async () => {
    const slow = slowAddressAt()
    const { user, form } = await formWithStationSelected(slow.addressAt)
    await dragFakePinTo(user, northOfDefaultLocation(1))

    await user.clear(addressBox(form))
    await selectAddress(user, form, '台北車站')
    await act(async () => slow.lookups[0].resolve('晚到的地址'))

    expect(addressBox(form)).toHaveValue(TAIPEI_STATION_ADDRESS.address)
    // 修改地址文字時小地圖會先收起，重新選取後是新的一張
    expect(within(form).getByRole('region', { name: '假選位置地圖' })).toHaveTextContent(
      '圖釘位置 25.0478,121.5170',
    )
    expect(within(form).getByRole('button', { name: '新增' })).toBeEnabled()
  })
})

describe('新增職缺的驗證', () => {
  it('必填欄位未填時不可送出，並在各欄位顯示錯誤提示', async () => {
    const user = userEvent.setup()
    renderApp()

    const form = await openCreateForm(user)
    await user.click(within(form).getByRole('button', { name: '新增' }))

    expect(within(form).getByRole('textbox', { name: '職稱' })).toHaveAccessibleDescription(
      '請填寫職稱',
    )
    expect(within(form).getByRole('textbox', { name: '公司名稱' })).toHaveAccessibleDescription(
      '請填寫公司名稱',
    )
    expect(within(form).getByRole('combobox', { name: '地址' })).toHaveAccessibleDescription(
      '請輸入地址並從建議中選取',
    )
    expect(within(form).getByRole('textbox', { name: '描述' })).toHaveAccessibleDescription(
      '請填寫描述',
    )
    expect(screen.getByRole('dialog', { name: '新增職缺' })).toBeInTheDocument()
  })

  it('只填空白也視為未填', async () => {
    const user = userEvent.setup()
    renderApp()

    const form = await openCreateForm(user)
    await user.type(within(form).getByRole('textbox', { name: '職稱' }), '   ')
    await user.click(within(form).getByRole('button', { name: '新增' }))

    expect(within(form).getByRole('textbox', { name: '職稱' })).toHaveAccessibleDescription(
      '請填寫職稱',
    )
  })

  it('未勾選任何僱用類型時不可送出並顯示提示', async () => {
    const user = userEvent.setup()
    renderApp()

    const form = await openCreateForm(user)
    await fillValidPartTimeJob(user, form)
    await user.click(within(form).getByRole('checkbox', { name: '打工' }))
    await user.click(within(form).getByRole('button', { name: '新增' }))

    expect(within(form).getByRole('group', { name: /僱用類型/ })).toHaveAccessibleDescription(
      '請至少勾選一種僱用類型',
    )
    expect(screen.getByRole('dialog', { name: '新增職缺' })).toBeInTheDocument()
  })

  it('勾選正職時要填月薪區間，未勾選時不顯示月薪欄位', async () => {
    const user = userEvent.setup()
    renderApp()

    const form = await openCreateForm(user)
    expect(within(form).queryByRole('textbox', { name: '月薪最低' })).not.toBeInTheDocument()
    await user.click(within(form).getByRole('checkbox', { name: '正職' }))
    await user.click(within(form).getByRole('button', { name: '新增' }))

    expect(within(form).getByRole('textbox', { name: '月薪最低' })).toHaveAccessibleDescription(
      '請填寫最低月薪',
    )
    expect(within(form).getByRole('textbox', { name: '月薪最高' })).toHaveAccessibleDescription(
      '請填寫最高月薪',
    )
  })

  it.each([
    ['0', '新台幣正整數'],
    ['-100', '新台幣正整數'],
    ['190.5', '新台幣正整數'],
    ['abc', '新台幣正整數'],
  ])('時薪填「%s」時顯示須為正整數的提示', async (amount) => {
    const user = userEvent.setup()
    renderApp()

    const form = await openCreateForm(user)
    await fillValidPartTimeJob(user, form)
    const min = within(form).getByRole('textbox', { name: '時薪最低' })
    await user.clear(min)
    await user.type(min, amount)
    await user.click(within(form).getByRole('button', { name: '新增' }))

    expect(min).toHaveAccessibleDescription('時薪須為新台幣正整數')
    expect(screen.getByRole('dialog', { name: '新增職缺' })).toBeInTheDocument()
  })

  it('薪資最低高於最高時不可送出並顯示提示', async () => {
    const user = userEvent.setup()
    renderApp()

    const form = await openCreateForm(user)
    await fillValidPartTimeJob(user, form)
    const min = within(form).getByRole('textbox', { name: '時薪最低' })
    await user.clear(min)
    await user.type(min, '300')
    await user.click(within(form).getByRole('button', { name: '新增' }))

    expect(within(form).getByRole('textbox', { name: '時薪最高' })).toHaveAccessibleDescription(
      '最低時薪不可高於最高時薪',
    )
    expect(screen.getByRole('dialog', { name: '新增職缺' })).toBeInTheDocument()
  })

  it('選取地址後又修改地址文字，需重新選取', async () => {
    const user = userEvent.setup()
    renderApp()

    const form = await openCreateForm(user)
    await fillValidPartTimeJob(user, form)
    await user.type(within(form).getByRole('combobox', { name: '地址' }), '附近')
    await user.click(within(form).getByRole('button', { name: '新增' }))

    expect(within(form).getByRole('combobox', { name: '地址' })).toHaveAccessibleDescription(
      '請輸入地址並從建議中選取',
    )
    expect(within(form).queryByRole('region', { name: '假選位置地圖' })).not.toBeInTheDocument()
  })

  it('文字欄位超過字數上限時不可送出並顯示提示，刪到上限內即可送出', async () => {
    const user = userEvent.setup()
    givenMockJobs([])
    renderApp()

    const form = await openCreateForm(user)
    await fillValidPartTimeJob(user, form)
    const title = within(form).getByRole('textbox', { name: '職稱' })
    await user.clear(title)
    await user.click(title)
    await user.paste('字'.repeat(101))
    const description = within(form).getByRole('textbox', { name: '描述' })
    await user.clear(description)
    await user.click(description)
    await user.paste('字'.repeat(5001))
    await user.click(within(form).getByRole('button', { name: '新增' }))

    expect(title).toHaveAccessibleDescription('職稱最多 100 個字')
    expect(description).toHaveAccessibleDescription('描述最多 5000 個字')
    expect(screen.getByRole('dialog', { name: '新增職缺' })).toBeInTheDocument()

    await user.type(title, '{Backspace}')
    await user.type(description, '{Backspace}')
    await user.click(within(form).getByRole('button', { name: '新增' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(await listedTitles()).toEqual(['字'.repeat(100)])
  })

  it('修正錯誤後提示隨即消失', async () => {
    const user = userEvent.setup()
    renderApp()

    const form = await openCreateForm(user)
    await user.click(within(form).getByRole('button', { name: '新增' }))
    const title = within(form).getByRole('textbox', { name: '職稱' })
    await user.type(title, '咖啡師')

    expect(title).not.toHaveAccessibleDescription()
  })
})

describe('新增後不在搜尋範圍內', () => {
  it('搜尋中心與搜尋範圍不變，顯示提示；「前往查看」讓地圖移到新職缺', async () => {
    const user = userEvent.setup()
    givenMockJobs([makeJob({ id: 'a', title: '既有職缺', location: northOfDefaultLocation(2) })])
    renderApp()

    const form = await openCreateForm(user)
    await fillValidPartTimeJob(user, form)
    // 圖釘拖到搜尋範圍（預設 5 公里）之外
    await dragFakePinTo(user, northOfDefaultLocation(8))
    await user.click(within(form).getByRole('button', { name: '新增' }))

    const notice = await savedJobNotice('已新增，但不在目前搜尋範圍內')
    const map = fakeMap()
    expect(map).toHaveTextContent('搜尋範圍圓 圓心 25.0478,121.5170 半徑 5 公里')
    expect(await listedTitles()).toEqual(['既有職缺'])

    await user.click(within(notice).getByRole('button', { name: '前往查看' }))

    expect(map).toHaveTextContent('地圖查看 咖啡師 25.1197,121.5170')
    expect(map).toHaveTextContent('搜尋範圍圓 圓心 25.0478,121.5170 半徑 5 公里')
    expect(screen.queryByText('已新增，但不在目前搜尋範圍內')).not.toBeInTheDocument()
  })

  it('在搜尋範圍內時不顯示提示，並選取新職缺', async () => {
    const user = userEvent.setup()
    givenMockJobs([])
    renderApp()

    const form = await openCreateForm(user)
    await fillValidPartTimeJob(user, form)
    await user.click(within(form).getByRole('button', { name: '新增' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    expect(screen.queryByText('已新增，但不在目前搜尋範圍內')).not.toBeInTheDocument()
    expect(fakeMap()).toHaveTextContent('地圖移到 咖啡師')
  })
})

describe('存檔後依 API 的查詢結果判斷是否提示', () => {
  it('API 重新查詢的清單含新職缺時不提示，即使與搜尋中心的距離超過搜尋範圍', async () => {
    const user = userEvent.setup()
    givenMockJobs([])
    givenSearchApiUsesRadius(10)
    renderApp()

    const form = await openCreateForm(user)
    await fillValidPartTimeJob(user, form)
    await dragFakePinTo(user, northOfDefaultLocation(8))
    await user.click(within(form).getByRole('button', { name: '新增' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    expect(await listedTitles()).toEqual(['咖啡師'])
    expect(fakeMap()).toHaveTextContent('地圖移到 咖啡師')
    expect(screen.queryByText(/已新增，但/)).not.toBeInTheDocument()
  })

  it('API 的「全部」結果也不含新職缺時，提示不在搜尋範圍內，即使距離在搜尋範圍內', async () => {
    const user = userEvent.setup()
    givenMockJobs([])
    givenSearchApiUsesRadius(1)
    renderApp()
    await user.click(await screen.findByRole('tab', { name: /正職/ }))

    const form = await openCreateForm(user)
    await fillValidPartTimeJob(user, form)
    await dragFakePinTo(user, northOfDefaultLocation(3))
    await user.click(within(form).getByRole('button', { name: '新增' }))

    expect(await screen.findByText('已新增，但不在目前搜尋範圍內')).toBeInTheDocument()
  })
})

describe('新增後不符合目前分頁', () => {
  it('在搜尋範圍內但不符合目前分頁時顯示提示，「前往查看」切到「全部」並選取新職缺', async () => {
    const user = userEvent.setup()
    givenMockJobs([makeJob({ id: 'a', title: '既有職缺', location: northOfDefaultLocation(2) })])
    renderApp()
    await user.click(await screen.findByRole('tab', { name: /正職/ }))

    const form = await openCreateForm(user)
    await fillValidPartTimeJob(user, form)
    await user.click(within(form).getByRole('button', { name: '新增' }))

    const notice = await savedJobNotice('已新增，但不符合目前分頁')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(await listedTitles()).toEqual(['既有職缺'])
    await user.click(within(notice).getByRole('button', { name: '前往查看' }))

    expect(screen.getByRole('tab', { name: /全部/ })).toHaveAttribute('aria-selected', 'true')
    await waitFor(async () => expect(await listedTitles()).toEqual(['咖啡師', '既有職缺']))
    const list = screen.getByRole('list', { name: '職缺清單' })
    expect(list.querySelector('[aria-current="true"]')).toHaveTextContent('咖啡師')
    expect(fakeMap()).toHaveTextContent('地圖移到 咖啡師')
    expect(screen.queryByText('已新增，但不符合目前分頁')).not.toBeInTheDocument()
  })

  it('同時不在搜尋範圍內時，以不在搜尋範圍內的提示為優先', async () => {
    const user = userEvent.setup()
    givenMockJobs([])
    renderApp()
    await user.click(await screen.findByRole('tab', { name: /正職/ }))

    const form = await openCreateForm(user)
    await fillValidPartTimeJob(user, form)
    await dragFakePinTo(user, northOfDefaultLocation(8))
    await user.click(within(form).getByRole('button', { name: '新增' }))

    expect(await screen.findByText('已新增，但不在目前搜尋範圍內')).toBeInTheDocument()
    expect(screen.queryByText('已新增，但不符合目前分頁')).not.toBeInTheDocument()
  })
})

describe('未設定 Google Maps 金鑰', () => {
  it('表單的地址欄停用並說明無法新增或更改職缺地點的原因', async () => {
    const user = userEvent.setup()
    givenMockJobs([])
    renderApp({ addressSearch: missingApiKeyAddressSearch() })

    const form = await openCreateForm(user)
    const address = within(form).getByRole('combobox', { name: '地址' })

    expect(address).toBeDisabled()
    expect(address).toHaveAccessibleDescription(
      '未設定 Google Maps 金鑰，無法搜尋地址，因此無法新增或更改職缺地點。',
    )
  })
})

describe('新增失敗', () => {
  it.each([
    ['serverError', '伺服器發生錯誤，請稍後再試'],
    ['offline', '無法連線，請檢查網路'],
    ['timeout', '連線逾時，請再試一次'],
  ] as const)('%s 時顯示「%s」且表單內容保留，改回正常後可直接重試', async (mode, message) => {
    const user = userEvent.setup()
    givenMockJobs([])
    givenWriteFailure(mode)
    // 逾時固定 8 秒；測試注入較短的逾時，模擬 API 一樣永不回應
    renderApp({ timeoutMs: 50 })

    const form = await openCreateForm(user)
    await fillValidPartTimeJob(user, form)
    await user.click(within(form).getByRole('button', { name: '新增' }))

    expect(await within(form).findByRole('alert')).toHaveTextContent(message)
    expect(within(form).getByRole('textbox', { name: '職稱' })).toHaveValue('咖啡師')
    expect(within(form).getByRole('textbox', { name: '時薪最高' })).toHaveValue('230')

    givenWriteFailure('normal')
    await user.click(within(form).getByRole('button', { name: '新增' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(await listedTitles()).toEqual(['咖啡師'])
  })

  it('瀏覽器儲存空間已滿而存不進去時顯示錯誤且表單保留，空間恢復後可直接重試', async () => {
    const user = userEvent.setup()
    givenMockJobs([])
    renderApp()

    const form = await openCreateForm(user)
    await fillValidPartTimeJob(user, form)
    const restoreStorage = givenStorageFull()
    try {
      await user.click(within(form).getByRole('button', { name: '新增' }))

      expect(await within(form).findByRole('alert')).toHaveTextContent('伺服器發生錯誤，請稍後再試')
      expect(within(form).getByRole('textbox', { name: '職稱' })).toHaveValue('咖啡師')
    } finally {
      restoreStorage()
    }

    await user.click(within(form).getByRole('button', { name: '新增' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(await listedTitles()).toEqual(['咖啡師'])
  })
})
