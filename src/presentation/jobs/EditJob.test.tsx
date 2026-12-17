import { listedTitles, fakeMap, savedJobNotice } from '../../test/screen'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { storedJob } from '../../test/browser-storage'
import { dragFakeMapTo, dragFakePinTo } from '../../test/fake-map-actions'
import { makeJob, northOfDefaultLocation } from '../../test/job-fixtures'
import {
  givenMockJobs,
  givenSearchFailsFor,
  givenWriteFailure,
  setMockApiDelay,
} from '../../test/mock-api'
import { renderApp } from '../../test/render-app'

const storeManager = makeJob({
  id: 'b',
  title: '門市店長',
  companyName: '大安餐飲有限公司',
  location: northOfDefaultLocation(1),
  employmentTypes: ['fullTime', 'partTime'],
  address: '台北市大安區忠孝東路四段 1 號',
  description: '負責門市營運與排班',
})

/** 在清單中點開指定職稱的詳情，再按「編輯」，回傳編輯表單 */
async function openEditForm(user: UserEvent, title: string) {
  const list = await screen.findByRole('list', { name: '職缺清單' })
  await user.click(within(list).getByRole('button', { name: new RegExp(title) }))
  const detail = await screen.findByRole('dialog', { name: title })
  await user.click(within(detail).getByRole('button', { name: '編輯' }))
  return screen.getByRole('dialog', { name: '編輯職缺' })
}

describe('編輯職缺', () => {
  // React 對同一處缺 key 的警告只發一次（模組層級去重），因此此測試放在最前面
  it('開啟編輯表單時不出現 React 清單 key 警告', async () => {
    const consoleError = vi.spyOn(console, 'error')
    try {
      const user = userEvent.setup()
      givenMockJobs([storeManager])
      renderApp()

      await openEditForm(user, '門市店長')

      const keyWarnings = consoleError.mock.calls.filter((args) =>
        args.some((arg) => typeof arg === 'string' && arg.includes('unique "key" prop')),
      )
      expect(keyWarnings).toEqual([])
    } finally {
      consoleError.mockRestore()
    }
  })

  it('從詳情進入編輯，表單帶入現有內容、地址與圖釘位置', async () => {
    const user = userEvent.setup()
    givenMockJobs([storeManager])
    renderApp()

    const form = await openEditForm(user, '門市店長')

    expect(within(form).getByRole('textbox', { name: '職稱' })).toHaveValue('門市店長')
    expect(within(form).getByRole('textbox', { name: '公司名稱' })).toHaveValue('大安餐飲有限公司')
    expect(within(form).getByRole('checkbox', { name: '正職' })).toBeChecked()
    expect(within(form).getByRole('checkbox', { name: '打工' })).toBeChecked()
    expect(within(form).getByRole('textbox', { name: '月薪最低' })).toHaveValue('32000')
    expect(within(form).getByRole('textbox', { name: '月薪最高' })).toHaveValue('45000')
    expect(within(form).getByRole('textbox', { name: '時薪最低' })).toHaveValue('190')
    expect(within(form).getByRole('textbox', { name: '時薪最高' })).toHaveValue('220')
    expect(within(form).getByRole('combobox', { name: '地址' })).toHaveValue(
      '台北市大安區忠孝東路四段 1 號',
    )
    expect(within(form).getByRole('region', { name: '假選位置地圖' })).toHaveTextContent(
      '圖釘位置 25.0568,121.5170',
    )
    expect(within(form).getByRole('textbox', { name: '描述' })).toHaveValue('負責門市營運與排班')
    expect(within(form).getByRole('button', { name: '儲存' })).toBeInTheDocument()
  })

  it('存檔成功後回到詳情，清單、地圖與詳情都顯示更新後的內容', async () => {
    const user = userEvent.setup()
    givenMockJobs([storeManager])
    renderApp()

    const form = await openEditForm(user, '門市店長')
    const title = within(form).getByRole('textbox', { name: '職稱' })
    await user.clear(title)
    await user.type(title, '資深店長')
    await user.click(within(form).getByRole('button', { name: '儲存' }))

    const detail = await screen.findByRole('dialog', { name: '資深店長' })
    expect(within(detail).getByText('大安餐飲有限公司')).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: '編輯職缺' })).not.toBeInTheDocument()
    expect(await listedTitles()).toEqual(['資深店長'])
    const map = fakeMap()
    expect(
      within(map).getByRole('button', { name: '標記 資深店長（兩者皆是）' }),
    ).toBeInTheDocument()
  })

  it('取消打工後存檔，時薪區間被移除，詳情只剩月薪', async () => {
    const user = userEvent.setup()
    givenMockJobs([storeManager])
    renderApp()

    const form = await openEditForm(user, '門市店長')
    await user.click(within(form).getByRole('checkbox', { name: '打工' }))
    await user.click(within(form).getByRole('button', { name: '儲存' }))

    const detail = await screen.findByRole('dialog', { name: '門市店長' })
    await waitFor(() => expect(within(detail).queryByText(/時薪/)).not.toBeInTheDocument())
    expect(within(detail).getByText('月薪 32,000–45,000 元')).toBeInTheDocument()
    expect(within(detail).queryByText('打工')).not.toBeInTheDocument()
    const stored = storedJob('b')
    expect(stored?.employmentTypes).toEqual(['fullTime'])
    expect(stored?.salary).not.toHaveProperty('hourly')
    // 再次編輯時，打工與時薪欄位不會帶回舊值
    await user.click(within(detail).getByRole('button', { name: '編輯' }))
    const again = screen.getByRole('dialog', { name: '編輯職缺' })
    expect(within(again).getByRole('checkbox', { name: '打工' })).not.toBeChecked()
    await user.click(within(again).getByRole('checkbox', { name: '打工' }))
    expect(within(again).getByRole('textbox', { name: '時薪最低' })).toHaveValue('')
  })

  it('可重新選取地址並拖動圖釘更正地點，存檔的地址與座標都是圖釘的新位置', async () => {
    const user = userEvent.setup()
    givenMockJobs([storeManager])
    renderApp()

    const form = await openEditForm(user, '門市店長')
    const address = within(form).getByRole('combobox', { name: '地址' })
    await user.clear(address)
    await user.type(address, '台北車站')
    await user.click(await within(form).findByRole('option', { name: /台北車站/ }))
    expect(within(form).getByRole('region', { name: '假選位置地圖' })).toHaveTextContent(
      '圖釘位置 25.0478,121.5170',
    )
    await dragFakePinTo(user, northOfDefaultLocation(2))
    await waitFor(() =>
      expect(within(form).getByRole('combobox', { name: '地址' })).toHaveValue(
        '假地址 25.0658,121.5170',
      ),
    )
    await user.click(within(form).getByRole('button', { name: '儲存' }))

    const detail = await screen.findByRole('dialog', { name: '門市店長' })
    expect(await within(detail).findByText('假地址 25.0658,121.5170')).toBeInTheDocument()
    expect(storedJob('b')).toMatchObject({
      address: '假地址 25.0658,121.5170',
      location: northOfDefaultLocation(2),
    })
  })

  it('取消編輯回到詳情，內容不變', async () => {
    const user = userEvent.setup()
    givenMockJobs([storeManager])
    renderApp()

    const form = await openEditForm(user, '門市店長')
    await user.clear(within(form).getByRole('textbox', { name: '職稱' }))
    await user.click(within(form).getByRole('button', { name: '取消' }))

    expect(screen.getByRole('dialog', { name: '門市店長' })).toBeInTheDocument()
    expect(storedJob('b')).toEqual(storeManager)
  })
})

describe('編輯後不在搜尋範圍內或不符合目前分頁', () => {
  const nearby = makeJob({ id: 'a', title: '既有職缺', location: northOfDefaultLocation(2) })

  it('不在搜尋範圍內：關閉詳情並顯示提示，「前往查看」讓地圖移到該職缺，搜尋中心與範圍不變', async () => {
    const user = userEvent.setup()
    givenMockJobs([storeManager, nearby])
    renderApp()

    const form = await openEditForm(user, '門市店長')
    await dragFakePinTo(user, northOfDefaultLocation(8))
    await user.click(within(form).getByRole('button', { name: '儲存' }))

    const notice = await savedJobNotice('已更新，但不在目前搜尋範圍內')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(await listedTitles()).toEqual(['既有職缺'])
    const map = fakeMap()
    expect(map).toHaveTextContent('搜尋範圍圓 圓心 25.0478,121.5170 半徑 5 公里')
    await user.click(within(notice).getByRole('button', { name: '前往查看' }))

    expect(map).toHaveTextContent('地圖查看 門市店長 25.1197,121.5170')
    expect(map).toHaveTextContent('搜尋範圍圓 圓心 25.0478,121.5170 半徑 5 公里')
    expect(screen.queryByText('已更新，但不在目前搜尋範圍內')).not.toBeInTheDocument()
  })

  /** 把「門市店長」編輯到搜尋範圍外，再按「前往查看」，回傳假地圖 */
  async function viewJobMovedOutOfSearchArea(user: UserEvent) {
    givenMockJobs([storeManager, nearby])
    renderApp()
    const form = await openEditForm(user, '門市店長')
    await dragFakePinTo(user, northOfDefaultLocation(8))
    await user.click(within(form).getByRole('button', { name: '儲存' }))
    const notice = await savedJobNotice('已更新，但不在目前搜尋範圍內')
    await user.click(within(notice).getByRole('button', { name: '前往查看' }))
    const map = fakeMap()
    expect(map).toHaveTextContent('地圖查看 門市店長')
    return map
  }

  /** 把「門市店長」編輯到搜尋範圍外，回傳存檔後提示 */
  async function moveStoreManagerOutOfSearchArea(user: UserEvent) {
    givenMockJobs([storeManager, nearby])
    renderApp()
    const form = await openEditForm(user, '門市店長')
    await dragFakePinTo(user, northOfDefaultLocation(8))
    await user.click(within(form).getByRole('button', { name: '儲存' }))
    return savedJobNotice('已更新，但不在目前搜尋範圍內')
  }

  /** 搜尋範圍放大到 10 公里，讓「門市店長」回到清單，點開詳情後刪除並確認 */
  async function deleteStoreManagerFromList(user: UserEvent) {
    fireEvent.change(screen.getByRole('slider', { name: '搜尋範圍' }), { target: { value: '10' } })
    await waitFor(async () => expect(await listedTitles()).toContain('門市店長'))
    const list = screen.getByRole('list', { name: '職缺清單' })
    await user.click(within(list).getByRole('button', { name: /門市店長/ }))
    const detail = await screen.findByRole('dialog', { name: '門市店長' })
    await user.click(within(detail).getByRole('button', { name: '刪除' }))
    const confirm = screen.getByRole('alertdialog', { name: '確定要刪除這筆職缺？' })
    await user.click(within(confirm).getByRole('button', { name: '確定刪除' }))
  }

  it('刪除進行中就關掉詳情，刪除完成後選取與「前往查看」標示的位置仍會清掉', async () => {
    const user = userEvent.setup()
    const map = await viewJobMovedOutOfSearchArea(user)
    setMockApiDelay(200)

    await deleteStoreManagerFromList(user)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(map).toHaveTextContent('地圖移到 門市店長')

    await waitFor(() => expect(map).not.toHaveTextContent('地圖查看'), { timeout: 3000 })
    expect(map).toHaveTextContent('地圖移到 （無）')
  })

  it('還沒按「前往查看」就換了搜尋中心，存檔後提示收掉', async () => {
    const user = userEvent.setup()
    await moveStoreManagerOutOfSearchArea(user)

    await dragFakeMapTo(user, northOfDefaultLocation(1))
    await user.click(screen.getByRole('button', { name: '搜尋此區域' }))

    await waitFor(() =>
      expect(screen.queryByText('已更新，但不在目前搜尋範圍內')).not.toBeInTheDocument(),
    )
  })

  it('還沒按「前往查看」就刪除了該職缺，存檔後提示收掉', async () => {
    const user = userEvent.setup()
    await moveStoreManagerOutOfSearchArea(user)

    await deleteStoreManagerFromList(user)

    await waitFor(() =>
      expect(screen.queryByText('已更新，但不在目前搜尋範圍內')).not.toBeInTheDocument(),
    )
  })

  it('還沒按「前往查看」就重設資料，存檔後提示收掉', async () => {
    const user = userEvent.setup()
    await moveStoreManagerOutOfSearchArea(user)

    await user.click(screen.getByRole('button', { name: '開啟測試面板' }))
    const panel = screen.getByRole('dialog', { name: '測試面板' })
    await user.click(within(panel).getByRole('button', { name: '重設資料' }))
    const confirm = screen.getByRole('alertdialog', { name: '確定要重設資料？' })
    await user.click(within(confirm).getByRole('button', { name: '確定重設' }))

    await waitFor(() =>
      expect(screen.queryByText('已更新，但不在目前搜尋範圍內')).not.toBeInTheDocument(),
    )
  })

  it('重設資料後，選取與「前往查看」標示的位置都清空', async () => {
    const user = userEvent.setup()
    // 與初始資料中最近的一筆（job-041 會計專員）同識別碼：重設後若選取沒清，那筆會被標成選取
    const sameIdAsSeed = makeJob({
      id: 'job-041',
      title: '使用者的職缺',
      location: northOfDefaultLocation(1),
    })
    givenMockJobs([storeManager, sameIdAsSeed])
    renderApp()
    const form = await openEditForm(user, '門市店長')
    await dragFakePinTo(user, northOfDefaultLocation(8))
    await user.click(within(form).getByRole('button', { name: '儲存' }))
    const notice = await savedJobNotice('已更新，但不在目前搜尋範圍內')
    await user.click(within(notice).getByRole('button', { name: '前往查看' }))
    await user.click(within(fakeMap()).getByRole('button', { name: /標記 使用者的職缺/ }))
    expect(fakeMap()).toHaveTextContent('地圖查看 門市店長')
    expect(fakeMap()).toHaveTextContent('地圖移到 使用者的職缺')

    await user.click(screen.getByRole('button', { name: '開啟測試面板' }))
    const panel = screen.getByRole('dialog', { name: '測試面板' })
    await user.click(within(panel).getByRole('button', { name: '重設資料' }))
    const confirm = screen.getByRole('alertdialog', { name: '確定要重設資料？' })
    await user.click(within(confirm).getByRole('button', { name: '確定重設' }))

    await waitFor(async () => expect(await listedTitles()).toContain('會計專員'))
    expect(fakeMap()).not.toHaveTextContent('地圖查看')
    expect(fakeMap()).toHaveTextContent('地圖移到 （無）')
    const list = screen.getByRole('list', { name: '職缺清單' })
    expect(list.querySelector('[aria-current="true"]')).toBeNull()
  })

  it('重設進行中就關掉測試面板，重設完成後「前往查看」標示的位置仍會清掉', async () => {
    const user = userEvent.setup()
    const map = await viewJobMovedOutOfSearchArea(user)
    setMockApiDelay(200)

    await user.click(screen.getByRole('button', { name: '開啟測試面板' }))
    const panel = screen.getByRole('dialog', { name: '測試面板' })
    await user.click(within(panel).getByRole('button', { name: '重設資料' }))
    const confirm = screen.getByRole('alertdialog', { name: '確定要重設資料？' })
    await user.click(within(confirm).getByRole('button', { name: '確定重設' }))
    await user.click(screen.getByRole('button', { name: '關閉測試面板' }))
    expect(map).toHaveTextContent('地圖查看 門市店長')

    await waitFor(() => expect(map).not.toHaveTextContent('地圖查看'), { timeout: 3000 })
  })

  it('「前往查看」之後換了搜尋中心，地圖不再標示查看的位置', async () => {
    const user = userEvent.setup()
    const map = await viewJobMovedOutOfSearchArea(user)

    await dragFakeMapTo(user, northOfDefaultLocation(1))
    await user.click(screen.getByRole('button', { name: '搜尋此區域' }))

    await waitFor(() => expect(map).not.toHaveTextContent('地圖查看'))
  })

  it('「前往查看」之後只調整搜尋範圍，地圖仍標示查看的位置；刪除該職缺後不再標示', async () => {
    const user = userEvent.setup()
    const map = await viewJobMovedOutOfSearchArea(user)

    fireEvent.change(screen.getByRole('slider', { name: '搜尋範圍' }), { target: { value: '10' } })
    await waitFor(async () => expect(await listedTitles()).toContain('門市店長'))
    expect(map).toHaveTextContent('地圖查看 門市店長')

    const list = screen.getByRole('list', { name: '職缺清單' })
    await user.click(within(list).getByRole('button', { name: /門市店長/ }))
    const detail = await screen.findByRole('dialog', { name: '門市店長' })
    await user.click(within(detail).getByRole('button', { name: '刪除' }))
    const confirm = screen.getByRole('alertdialog', { name: '確定要刪除這筆職缺？' })
    await user.click(within(confirm).getByRole('button', { name: '確定刪除' }))

    await waitFor(() => expect(map).not.toHaveTextContent('地圖查看'))
  })

  it('無法查詢「全部」分頁而分辨不出原因時，以「不在目前搜尋範圍內」提示', async () => {
    const user = userEvent.setup()
    givenMockJobs([storeManager, nearby])
    renderApp()
    await user.click(await screen.findByRole('tab', { name: /打工/ }))
    await waitFor(async () => expect(await listedTitles()).toEqual(['門市店長']))
    givenSearchFailsFor('all')

    const form = await openEditForm(user, '門市店長')
    await user.click(within(form).getByRole('checkbox', { name: '打工' }))
    await user.click(within(form).getByRole('button', { name: '儲存' }))

    expect(await screen.findByText('已更新，但不在目前搜尋範圍內')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('不符合目前分頁：關閉詳情並顯示提示，「前往查看」切到「全部」並選取該職缺', async () => {
    const user = userEvent.setup()
    givenMockJobs([storeManager, nearby])
    renderApp()
    await user.click(await screen.findByRole('tab', { name: /打工/ }))
    await waitFor(async () => expect(await listedTitles()).toEqual(['門市店長']))

    const form = await openEditForm(user, '門市店長')
    await user.click(within(form).getByRole('checkbox', { name: '打工' }))
    await user.click(within(form).getByRole('button', { name: '儲存' }))

    const notice = await savedJobNotice('已更新，但不符合目前分頁')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByText(/不在目前搜尋範圍內/)).not.toBeInTheDocument()
    await user.click(within(notice).getByRole('button', { name: '前往查看' }))

    expect(screen.getByRole('tab', { name: /全部/ })).toHaveAttribute('aria-selected', 'true')
    await waitFor(async () => expect(await listedTitles()).toEqual(['門市店長', '既有職缺']))
    const list = screen.getByRole('list', { name: '職缺清單' })
    expect(list.querySelector('[aria-current="true"]')).toHaveTextContent('門市店長')
    expect(fakeMap()).toHaveTextContent('地圖移到 門市店長')
    expect(screen.queryByText('已更新，但不符合目前分頁')).not.toBeInTheDocument()
  })
})

describe('編輯職缺的驗證', () => {
  it('與新增相同：清空必填欄位時不可存檔並顯示提示', async () => {
    const user = userEvent.setup()
    givenMockJobs([storeManager])
    renderApp()

    const form = await openEditForm(user, '門市店長')
    await user.clear(within(form).getByRole('textbox', { name: '職稱' }))
    const max = within(form).getByRole('textbox', { name: '時薪最高' })
    await user.clear(max)
    await user.type(max, '100')
    await user.click(within(form).getByRole('button', { name: '儲存' }))

    expect(within(form).getByRole('textbox', { name: '職稱' })).toHaveAccessibleDescription(
      '請填寫職稱',
    )
    expect(max).toHaveAccessibleDescription('最低時薪不可高於最高時薪')
    expect(screen.getByRole('dialog', { name: '編輯職缺' })).toBeInTheDocument()
    expect(storedJob('b')).toEqual(storeManager)
  })
})

describe('編輯失敗', () => {
  it.each([
    ['serverError', '伺服器發生錯誤，請稍後再試'],
    ['offline', '無法連線，請檢查網路'],
    ['timeout', '連線逾時，請再試一次'],
  ] as const)('%s 時顯示「%s」且表單內容保留，改回正常後可直接重試', async (mode, message) => {
    const user = userEvent.setup()
    givenMockJobs([storeManager])
    // 逾時固定 8 秒；測試注入較短的逾時，模擬 API 一樣永不回應
    renderApp({ timeoutMs: 50 })

    const form = await openEditForm(user, '門市店長')
    givenWriteFailure(mode)
    const title = within(form).getByRole('textbox', { name: '職稱' })
    await user.clear(title)
    await user.type(title, '資深店長')
    await user.click(within(form).getByRole('button', { name: '儲存' }))

    expect(await within(form).findByRole('alert')).toHaveTextContent(message)
    expect(title).toHaveValue('資深店長')

    givenWriteFailure('normal')
    await user.click(within(form).getByRole('button', { name: '儲存' }))

    expect(await screen.findByRole('dialog', { name: '資深店長' })).toBeInTheDocument()
  })
})
