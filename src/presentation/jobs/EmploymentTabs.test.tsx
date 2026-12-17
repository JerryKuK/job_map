import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { givenMockJobs, setMockApiDelay } from '../../test/mock-api'
import { makeJob, northOfDefaultLocation } from '../../test/job-fixtures'
import { renderApp } from '../../test/render-app'

// 搜尋範圍（預設 5 公里）內：只有正職、兩者皆是、只有打工各 1 筆；範圍外另有正職與打工各 1 筆
function givenMixedJobs() {
  givenMockJobs([
    makeJob({ id: 'f1', title: '前端工程師', location: northOfDefaultLocation(0.5) }),
    makeJob({
      id: 'b1',
      title: '門市店長',
      location: northOfDefaultLocation(1),
      employmentTypes: ['fullTime', 'partTime'],
    }),
    makeJob({
      id: 'p1',
      title: '咖啡師',
      location: northOfDefaultLocation(2),
      employmentTypes: ['partTime'],
    }),
    makeJob({ id: 'f-far', title: '遠方正職', location: northOfDefaultLocation(8) }),
    makeJob({
      id: 'p-far',
      title: '遠方打工',
      location: northOfDefaultLocation(9),
      employmentTypes: ['partTime'],
    }),
  ])
}

async function listedTitles() {
  const list = await screen.findByRole('list', { name: '職缺清單' })
  return within(list)
    .getAllByRole('listitem')
    .map((item) => within(item).getByRole('heading').textContent)
}

describe('僱用類型分頁', () => {
  it('有全部、正職、打工三個分頁，預設選取全部並列出所有僱用類型', async () => {
    givenMixedJobs()
    renderApp()

    const tablist = screen.getByRole('tablist', { name: '僱用類型' })
    const tabs = within(tablist).getAllByRole('tab')
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      expect.stringContaining('全部'),
      expect.stringContaining('正職'),
      expect.stringContaining('打工'),
    ])
    expect(screen.getByRole('tab', { name: /^全部/ })).toHaveAttribute('aria-selected', 'true')
    expect(await listedTitles()).toEqual(['前端工程師', '門市店長', '咖啡師'])
  })

  it('切換到正職或打工分頁後，清單隨即只列出包含該僱用類型的職缺；兩者皆是的職缺兩邊都有', async () => {
    const user = userEvent.setup()
    givenMixedJobs()
    renderApp()
    await screen.findByRole('list', { name: '職缺清單' })

    await user.click(screen.getByRole('tab', { name: /^正職/ }))
    expect(screen.getByRole('tab', { name: /^正職/ })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: /^全部/ })).toHaveAttribute('aria-selected', 'false')
    expect(await listedTitles()).toEqual(['前端工程師', '門市店長'])

    await user.click(screen.getByRole('tab', { name: /^打工/ }))
    expect(await listedTitles()).toEqual(['門市店長', '咖啡師'])

    await user.click(screen.getByRole('tab', { name: /^全部/ }))
    expect(await listedTitles()).toEqual(['前端工程師', '門市店長', '咖啡師'])
  })

  it('每個分頁標籤顯示搜尋範圍內符合的筆數，兩者皆是的職缺兩邊都算', async () => {
    givenMixedJobs()
    renderApp()

    expect(await screen.findByRole('tab', { name: '全部 3' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: '正職 2' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: '打工 2' })).toBeInTheDocument()
  })

  it('切換分頁時各分頁標籤的筆數維持顯示', async () => {
    const user = userEvent.setup()
    setMockApiDelay(50)
    givenMixedJobs()
    renderApp()
    await screen.findByRole('tab', { name: '全部 3' })

    await user.click(screen.getByRole('tab', { name: /^打工/ }))

    // 新的清單還在載入時，筆數不會消失
    expect(screen.getByRole('status', { name: '載入中' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: '全部 3' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: '正職 2' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: '打工 2' })).toBeInTheDocument()
    expect(await listedTitles()).toEqual(['門市店長', '咖啡師'])
  })
})

describe('分頁的鍵盤操作與無障礙關聯', () => {
  it('左右方向鍵切換分頁並移動焦點，到頭時繞回另一端', async () => {
    givenMixedJobs()
    renderApp()
    const user = userEvent.setup()
    const allTab = await screen.findByRole('tab', { name: /全部/ })
    allTab.focus()

    await user.keyboard('{ArrowRight}')
    const fullTimeTab = screen.getByRole('tab', { name: /正職/ })
    expect(fullTimeTab).toHaveAttribute('aria-selected', 'true')
    expect(fullTimeTab).toHaveFocus()
    expect(await listedTitles()).toEqual(['前端工程師', '門市店長'])

    await user.keyboard('{ArrowLeft}{ArrowLeft}')
    const partTimeTab = screen.getByRole('tab', { name: /打工/ })
    expect(partTimeTab).toHaveAttribute('aria-selected', 'true')
    expect(partTimeTab).toHaveFocus()
  })

  it('只有選取中的分頁可用 Tab 鍵進入，分頁以 aria-controls 指向包含清單的分頁內容', async () => {
    givenMixedJobs()
    renderApp()
    const allTab = await screen.findByRole('tab', { name: /全部/ })

    expect(allTab).toHaveAttribute('tabindex', '0')
    expect(screen.getByRole('tab', { name: /正職/ })).toHaveAttribute('tabindex', '-1')
    const panel = screen.getByRole('tabpanel', { name: /全部/ })
    expect(allTab).toHaveAttribute('aria-controls', panel.id)
    expect(await within(panel).findByRole('list', { name: '職缺清單' })).toBeInTheDocument()
  })
})
