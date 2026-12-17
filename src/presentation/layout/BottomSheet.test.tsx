import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { makeJob, northOfDefaultLocation } from '../../test/job-fixtures'
import { givenMockJobs } from '../../test/mock-api'
import { renderApp } from '../../test/render-app'

// 手機版（<768px）的底部清單面板；斷點由 CSS 切換，這裡驗證面板的展開狀態與內容
describe('手機版底部清單面板', () => {
  // jsdom 不會真的捲動，改以記錄被捲到的元素來觀察
  let scrolled: Element[] = []
  beforeEach(() => {
    scrolled = []
    vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (this: Element) {
      scrolled.push(this)
    })
    givenMockJobs([
      makeJob({ id: 'a', title: '前端工程師', location: northOfDefaultLocation(1) }),
      makeJob({ id: 'b', title: '咖啡師', location: northOfDefaultLocation(2) }),
    ])
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('預設收合，讓出地圖的高度', () => {
    renderApp()

    expect(screen.getByRole('button', { name: '展開職缺清單' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })

  it('可以展開與再收合', async () => {
    renderApp()
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: '展開職缺清單' }))
    expect(screen.getByRole('button', { name: '收合職缺清單' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )

    await user.click(screen.getByRole('button', { name: '收合職缺清單' }))
    expect(screen.getByRole('button', { name: '展開職缺清單' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })

  it('握把上拉展開、下拉收合', async () => {
    renderApp()
    const user = userEvent.setup()
    const handle = screen.getByRole('button', { name: '展開職缺清單' })

    await user.pointer([
      { keys: '[TouchA>]', target: handle, coords: { clientY: 600 } },
      { pointerName: 'TouchA', coords: { clientY: 450 } },
      { keys: '[/TouchA]' },
    ])
    expect(handle).toHaveAttribute('aria-expanded', 'true')

    await user.pointer([
      { keys: '[TouchA>]', target: handle, coords: { clientY: 500 } },
      { pointerName: 'TouchA', coords: { clientY: 600 } },
      { keys: '[/TouchA]' },
    ])
    expect(handle).toHaveAttribute('aria-expanded', 'false')
  })

  it('收合時點地圖標記，面板展開並顯示對應的職缺', async () => {
    renderApp()
    const user = userEvent.setup()
    expect(screen.getByRole('button', { name: '展開職缺清單' })).toBeInTheDocument()

    await user.click(await screen.findByRole('button', { name: '標記 咖啡師（正職）' }))

    expect(screen.getByRole('button', { name: '收合職缺清單' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    const list = screen.getByRole('list', { name: '職缺清單' })
    const target = within(list).getByRole('heading', { name: '咖啡師' }).closest('li')
    expect(target).toHaveAttribute('aria-current', 'true')
    expect(scrolled).toContain(target)
  })

  it('收合時新增職缺存檔，職缺在清單中：面板展開並捲到新職缺', async () => {
    renderApp()
    const user = userEvent.setup()
    await waitFor(() => expect(screen.queryByText(/載入中/)).not.toBeInTheDocument())
    expect(screen.getByRole('button', { name: '展開職缺清單' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '新增職缺' }))
    const form = screen.getByRole('dialog', { name: '新增職缺' })
    await user.type(within(form).getByRole('textbox', { name: '職稱' }), '店員')
    await user.type(within(form).getByRole('textbox', { name: '公司名稱' }), '車站商店')
    await user.click(within(form).getByRole('checkbox', { name: '打工' }))
    await user.type(within(form).getByRole('textbox', { name: '時薪最低' }), '190')
    await user.type(within(form).getByRole('textbox', { name: '時薪最高' }), '230')
    await user.type(within(form).getByRole('combobox', { name: '地址' }), '台北車站')
    await user.click(await within(form).findByRole('option', { name: /台北車站/ }))
    await user.type(within(form).getByRole('textbox', { name: '描述' }), '負責收銀')
    await user.click(within(form).getByRole('button', { name: '新增' }))

    const list = screen.getByRole('list', { name: '職缺清單' })
    const target = (await within(list).findByRole('heading', { name: '店員' })).closest('li')
    await waitFor(() => expect(target).toHaveAttribute('aria-current', 'true'))
    expect(screen.getByRole('button', { name: '收合職缺清單' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    expect(scrolled).toContain(target)
  })

  it('收合時編輯存檔，職缺仍在清單中：面板展開並再次捲到該筆', async () => {
    renderApp()
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: '展開職缺清單' }))
    const list = await screen.findByRole('list', { name: '職缺清單' })
    await user.click(within(list).getByRole('button', { name: /咖啡師/ }))
    const detail = await screen.findByRole('dialog', { name: '咖啡師' })
    await user.click(within(detail).getByRole('button', { name: '編輯' }))
    // 編輯期間面板被收合（例如先在地圖下方收起面板再存檔）
    await user.click(screen.getByRole('button', { name: '收合職缺清單' }))
    scrolled = []

    const form = screen.getByRole('dialog', { name: '編輯職缺' })
    const title = within(form).getByRole('textbox', { name: '職稱' })
    await user.clear(title)
    await user.type(title, '資深咖啡師')
    await user.click(within(form).getByRole('button', { name: '儲存' }))

    await screen.findByRole('dialog', { name: '資深咖啡師' })
    const target = (await within(list).findByRole('heading', { name: '資深咖啡師' })).closest('li')
    await waitFor(() =>
      expect(screen.getByRole('button', { name: '收合職缺清單' })).toHaveAttribute(
        'aria-expanded',
        'true',
      ),
    )
    expect(target).toHaveAttribute('aria-current', 'true')
    expect(scrolled).toContain(target)
  })
})
