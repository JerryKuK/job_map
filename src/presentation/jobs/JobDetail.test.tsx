import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { expectFocusTrappedIn } from '../../test/focus'
import { makeJob, northOfDefaultLocation } from '../../test/job-fixtures'
import { givenMockJobs, givenReadFailure, givenWriteFailure } from '../../test/mock-api'
import { renderApp } from '../../test/render-app'

const storeManager = makeJob({
  id: 'b',
  title: '門市店長',
  companyName: '大安餐飲有限公司',
  location: northOfDefaultLocation(1.26),
  employmentTypes: ['fullTime', 'partTime'],
  address: '台北市大安區忠孝東路四段 1 號',
  description: '負責門市營運與排班',
  postedAt: '2026-12-01T01:00:00.000Z',
})

/** 在清單中點開指定職稱的職缺，回傳詳情視窗 */
async function openDetail(title: string) {
  const user = userEvent.setup()
  const list = await screen.findByRole('list', { name: '職缺清單' })
  await user.click(within(list).getByRole('button', { name: new RegExp(title) }))
  return { user, detail: await screen.findByRole('dialog', { name: title }) }
}

describe('職缺詳情', () => {
  it('點清單中的職缺會開啟詳情，顯示完整內容', async () => {
    givenMockJobs([storeManager])
    renderApp()

    const { detail } = await openDetail('門市店長')

    expect(within(detail).getByRole('heading', { name: '門市店長' })).toBeInTheDocument()
    expect(await within(detail).findByText('大安餐飲有限公司')).toBeInTheDocument()
    expect(within(detail).getByText('正職')).toBeInTheDocument()
    expect(within(detail).getByText('打工')).toBeInTheDocument()
    expect(within(detail).getByText('月薪 32,000–45,000 元')).toBeInTheDocument()
    expect(within(detail).getByText('時薪 190–220 元')).toBeInTheDocument()
    expect(within(detail).getByText('台北市大安區忠孝東路四段 1 號')).toBeInTheDocument()
    expect(within(detail).getByText('負責門市營運與排班')).toBeInTheDocument()
    // 刊登時間以台北時間顯示
    expect(within(detail).getByText('2026/12/01 09:00')).toBeInTheDocument()
  })

  it('詳情會向 API 取得這筆職缺的最新內容', async () => {
    givenMockJobs([storeManager])
    renderApp()
    await screen.findByRole('list', { name: '職缺清單' })
    // 清單載入後職缺內容在 API 端被改動
    givenMockJobs([{ ...storeManager, description: '改為負責新店籌備' }])

    const { detail } = await openDetail('門市店長')

    expect(await within(detail).findByText('改為負責新店籌備')).toBeInTheDocument()
  })

  it('職缺已不存在時，詳情顯示找不到的訊息', async () => {
    givenMockJobs([storeManager])
    renderApp()
    await screen.findByRole('list', { name: '職缺清單' })
    givenMockJobs([])

    const { detail } = await openDetail('門市店長')

    expect(await within(detail).findByRole('alert')).toHaveTextContent(
      '找不到這筆職缺，可能已被刪除',
    )
  })

  it('讀取最新內容失敗時依失敗種類顯示訊息，仍顯示清單帶來的內容', async () => {
    givenMockJobs([storeManager])
    renderApp()
    await screen.findByRole('list', { name: '職缺清單' })
    givenReadFailure('malformed')

    const { detail } = await openDetail('門市店長')

    expect(await within(detail).findByRole('alert')).toHaveTextContent(
      '無法載入最新的職缺內容：資料格式不正確',
    )
    expect(within(detail).getByText('負責門市營運與排班')).toBeInTheDocument()
  })

  it('讀取最新內容失敗時可按「重試」，成功後錯誤訊息消失並顯示最新內容', async () => {
    givenMockJobs([storeManager])
    renderApp()
    await screen.findByRole('list', { name: '職缺清單' })
    givenReadFailure('serverError')

    const { user, detail } = await openDetail('門市店長')
    expect(await within(detail).findByRole('alert')).toHaveTextContent(
      '無法載入最新的職缺內容：伺服器發生錯誤，請稍後再試',
    )

    givenReadFailure('normal')
    givenMockJobs([{ ...storeManager, description: '更新後的描述' }])
    await user.click(within(detail).getByRole('button', { name: '重試' }))

    expect(await within(detail).findByText('更新後的描述')).toBeInTheDocument()
    expect(within(detail).queryByRole('alert')).not.toBeInTheDocument()
  })

  it('焦點鎖在詳情內：Tab 與 Shift+Tab 不會移到背景', async () => {
    givenMockJobs([storeManager])
    renderApp()

    const { user, detail } = await openDetail('門市店長')
    await expectFocusTrappedIn(user, detail)
  })

  it('按「關閉」會關閉詳情', async () => {
    givenMockJobs([storeManager])
    renderApp()

    const { user, detail } = await openDetail('門市店長')
    await user.click(within(detail).getByRole('button', { name: '關閉' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('按 Esc', () => {
  it('詳情開著時按 Esc 關閉詳情', async () => {
    givenMockJobs([storeManager])
    renderApp()

    const { user } = await openDetail('門市店長')
    await user.keyboard('{Escape}')

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('刪除確認框開著時按 Esc 只關確認框，詳情仍開著；再按一次才關詳情', async () => {
    givenMockJobs([storeManager])
    renderApp()

    const { user, detail } = await openDetail('門市店長')
    await user.click(within(detail).getByRole('button', { name: '刪除' }))
    await user.keyboard('{Escape}')

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: '門市店長' })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('在詳情中開啟編輯表單後按 Esc，表單不關閉（避免誤觸丟掉輸入）', async () => {
    givenMockJobs([storeManager])
    renderApp()

    const { user, detail } = await openDetail('門市店長')
    await user.click(within(detail).getByRole('button', { name: '編輯' }))
    await user.keyboard('{Escape}')

    expect(screen.getByRole('dialog', { name: '編輯職缺' })).toBeInTheDocument()
  })
})

describe('刪除職缺', () => {
  const barista = makeJob({ id: 'c', title: '咖啡師', location: northOfDefaultLocation(2) })

  /** 列出清單上目前的職稱 */
  function listedTitles() {
    const list = screen.getByRole('list', { name: '職缺清單' })
    return within(list)
      .getAllByRole('listitem')
      .map((item) => within(item).getByRole('heading').textContent)
  }

  it('焦點鎖在確認框內：Tab 不會移到後面的詳情或背景', async () => {
    givenMockJobs([storeManager])
    renderApp()

    const { user, detail } = await openDetail('門市店長')
    await user.click(within(detail).getByRole('button', { name: '刪除' }))
    const confirm = screen.getByRole('alertdialog', { name: '確定要刪除這筆職缺？' })

    await expectFocusTrappedIn(user, confirm)
  })

  it('按下刪除後先出現確認框，取消時不刪除', async () => {
    givenMockJobs([storeManager, barista])
    renderApp()

    const { user, detail } = await openDetail('門市店長')
    await user.click(within(detail).getByRole('button', { name: '刪除' }))
    const confirm = screen.getByRole('alertdialog', { name: '確定要刪除這筆職缺？' })
    await user.click(within(confirm).getByRole('button', { name: '取消' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: '門市店長' })).toBeInTheDocument()
    expect(listedTitles()).toEqual(['門市店長', '咖啡師'])
  })

  it('確認刪除後關閉詳情，重新查詢的清單不再有這筆職缺', async () => {
    givenMockJobs([storeManager, barista])
    renderApp()

    const { user, detail } = await openDetail('門市店長')
    await user.click(within(detail).getByRole('button', { name: '刪除' }))
    const confirm = screen.getByRole('alertdialog', { name: '確定要刪除這筆職缺？' })
    await user.click(within(confirm).getByRole('button', { name: '確定刪除' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(listedTitles()).toEqual(['咖啡師'])
  })

  it('刪除的職缺已不存在時顯示錯誤訊息', async () => {
    givenMockJobs([storeManager, barista])
    renderApp()

    const { user, detail } = await openDetail('門市店長')
    // 開啟詳情後，職缺在 API 端已被刪除
    givenMockJobs([barista])
    await user.click(within(detail).getByRole('button', { name: '刪除' }))
    const confirm = screen.getByRole('alertdialog', { name: '確定要刪除這筆職缺？' })
    await user.click(within(confirm).getByRole('button', { name: '確定刪除' }))

    expect(await screen.findByText('刪除失敗：找不到這筆職缺，可能已被刪除')).toBeInTheDocument()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it.each([
    ['serverError', '伺服器發生錯誤，請稍後再試'],
    ['offline', '無法連線，請檢查網路'],
    ['timeout', '連線逾時，請再試一次'],
  ] as const)('%s 時顯示「刪除失敗：%s」，職缺保留，改回正常後可再刪除', async (mode, message) => {
    givenMockJobs([storeManager, barista])
    // 逾時固定 8 秒；測試注入較短的逾時，模擬 API 一樣永不回應
    renderApp({ timeoutMs: 50 })

    const { user, detail } = await openDetail('門市店長')
    givenWriteFailure(mode)
    await user.click(within(detail).getByRole('button', { name: '刪除' }))
    const confirm = screen.getByRole('alertdialog', { name: '確定要刪除這筆職缺？' })
    await user.click(within(confirm).getByRole('button', { name: '確定刪除' }))

    expect(await within(detail).findByText(`刪除失敗：${message}`)).toBeInTheDocument()
    expect(listedTitles()).toEqual(['門市店長', '咖啡師'])

    givenWriteFailure('normal')
    await user.click(within(detail).getByRole('button', { name: '刪除' }))
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: '確定刪除' }),
    )

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(listedTitles()).toEqual(['咖啡師'])
  })
})
