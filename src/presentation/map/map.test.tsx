import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dragFakeMapTo } from '../../test/fake-map-actions'
import { makeJob, northOfDefaultLocation } from '../../test/job-fixtures'
import { givenMockJobs } from '../../test/mock-api'
import { renderApp } from '../../test/render-app'

async function findMarkers() {
  return within(screen.getByRole('list', { name: '地圖標記' })).findAllByRole('button')
}

describe('地圖與標記', () => {
  it('以搜尋中心為中心，畫出搜尋範圍圓，並為搜尋範圍內的職缺放上標記', async () => {
    givenMockJobs([
      makeJob({ id: 'a', title: '前端工程師', location: northOfDefaultLocation(1) }),
      makeJob({ id: 'far', title: '太遠的職缺', location: northOfDefaultLocation(8) }),
    ])
    renderApp()

    const map = screen.getByRole('region', { name: '假地圖' })
    expect(within(map).getByText('地圖中心 25.0478,121.5170')).toBeInTheDocument()
    expect(
      within(map).getByText('搜尋範圍圓 圓心 25.0478,121.5170 半徑 5 公里'),
    ).toBeInTheDocument()
    expect((await findMarkers()).map((marker) => marker.textContent)).toEqual([
      '標記 前端工程師（正職）',
    ])
  })

  it('搜尋範圍改變時，搜尋範圍圓與標記跟著更新', async () => {
    givenMockJobs([
      makeJob({ id: 'near', title: '近的職缺', location: northOfDefaultLocation(3) }),
      makeJob({ id: 'mid', title: '十公里的職缺', location: northOfDefaultLocation(10) }),
    ])
    renderApp()
    expect((await findMarkers()).map((marker) => marker.textContent)).toEqual([
      '標記 近的職缺（正職）',
    ])

    fireEvent.change(screen.getByRole('slider', { name: '搜尋範圍' }), {
      target: { value: '12' },
    })

    const map = screen.getByRole('region', { name: '假地圖' })
    expect(
      within(map).getByText('搜尋範圍圓 圓心 25.0478,121.5170 半徑 12 公里'),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(
        within(screen.getByRole('list', { name: '地圖標記' }))
          .getAllByRole('button')
          .map((marker) => marker.textContent),
      ).toEqual(['標記 近的職缺（正職）', '標記 十公里的職缺（正職）']),
    )
  })

  it('正職、打工、兩者皆是以三種顏色的標記區分，顏色與圖例一致', async () => {
    givenMockJobs([
      makeJob({ id: 'f', title: '工程師', location: northOfDefaultLocation(1) }),
      makeJob({
        id: 'p',
        title: '咖啡師',
        location: northOfDefaultLocation(2),
        employmentTypes: ['partTime'],
      }),
      makeJob({
        id: 'b',
        title: '店長',
        location: northOfDefaultLocation(3),
        employmentTypes: ['fullTime', 'partTime'],
      }),
    ])
    renderApp()

    const markers = await findMarkers()
    expect(markers.map((marker) => marker.textContent)).toEqual([
      '標記 工程師（正職）',
      '標記 咖啡師（打工）',
      '標記 店長（兩者皆是）',
    ])

    const legend = within(screen.getByRole('list', { name: '圖例' }))
    const legendColor = (label: string) =>
      (legend.getByText(label).previousElementSibling as HTMLElement).style.backgroundColor
    const colors = markers.map((marker) => marker.dataset.color)
    expect(new Set(colors).size).toBe(3)
    // jsdom 會把色碼轉成 rgb()，以瀏覽器解析後的值比較
    const normalize = (color: string | undefined) => {
      const probe = document.createElement('span')
      probe.style.backgroundColor = color ?? ''
      return probe.style.backgroundColor
    }
    expect(colors.map(normalize)).toStrictEqual([
      legendColor('正職'),
      legendColor('打工'),
      legendColor('兩者皆是'),
    ])
  })
})

describe('地圖與清單連動', () => {
  const twoJobs = () =>
    givenMockJobs([
      makeJob({ id: 'a', title: '前端工程師', location: northOfDefaultLocation(1) }),
      makeJob({ id: 'b', title: '咖啡師', location: northOfDefaultLocation(2) }),
    ])

  // jsdom 不會真的捲動，改以記錄被捲到的元素來觀察
  let scrolled: Element[] = []
  beforeEach(() => {
    scrolled = []
    vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (this: Element) {
      scrolled.push(this)
    })
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('點地圖標記時，清單捲到該筆並標示', async () => {
    twoJobs()
    renderApp()
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: '標記 咖啡師（正職）' }))

    const list = screen.getByRole('list', { name: '職缺清單' })
    const target = within(list).getByRole('heading', { name: '咖啡師' }).closest('li')
    expect(target).toHaveAttribute('aria-current', 'true')
    expect(
      within(list).getByRole('heading', { name: '前端工程師' }).closest('li'),
    ).not.toHaveAttribute('aria-current')
    expect(scrolled).toContain(target)
  })

  it('點清單某一筆時，地圖移到該標記', async () => {
    twoJobs()
    renderApp()
    const user = userEvent.setup()
    const map = screen.getByRole('region', { name: '假地圖' })
    expect(within(map).getByText('地圖移到 （無）')).toBeInTheDocument()

    await user.click(await screen.findByRole('button', { name: '前端工程師' }))

    expect(within(map).getByText('地圖移到 前端工程師')).toBeInTheDocument()
  })

  it('拖走地圖後再點同一筆，地圖再移回該標記一次', async () => {
    twoJobs()
    renderApp()
    const user = userEvent.setup()
    const map = screen.getByRole('region', { name: '假地圖' })

    await user.click(await screen.findByRole('button', { name: '前端工程師' }))
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: '關閉' }),
    )
    expect(within(map).getByText('移到選取的職缺 1 次')).toBeInTheDocument()
    await dragFakeMapTo(user, northOfDefaultLocation(6))

    await user.click(screen.getByRole('button', { name: '前端工程師' }))

    expect(within(map).getByText('地圖移到 前端工程師')).toBeInTheDocument()
    expect(within(map).getByText('移到選取的職缺 2 次')).toBeInTheDocument()
  })

  it('刪除已選取的職缺後清除選取：重設資料讓它回來時不再是選取狀態', async () => {
    // 使用初始資料：重設資料後被刪除的職缺會以相同識別碼回來
    renderApp()
    const user = userEvent.setup()

    const list = await screen.findByRole('list', { name: '職缺清單' })
    await user.click(within(list).getAllByRole('button')[0])
    const detail = await screen.findByRole('dialog')
    await user.click(within(detail).getByRole('button', { name: '刪除' }))
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: '確定刪除' }),
    )
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    await user.click(screen.getByRole('button', { name: '開啟測試面板' }))
    await user.click(screen.getByRole('button', { name: '重設資料' }))
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: '確定重設' }),
    )
    await screen.findByText('已還原成初始資料')

    expect(
      screen.getByRole('list', { name: '職缺清單' }).querySelector('[aria-current="true"]'),
    ).toBeNull()
    expect(screen.getByRole('region', { name: '假地圖' })).toHaveTextContent('地圖移到 （無）')
  })

  it('從詳情刪除職缺後，該標記從地圖消失', async () => {
    twoJobs()
    renderApp()
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: '前端工程師' }))
    const detail = await screen.findByRole('dialog')
    await user.click(within(detail).getByRole('button', { name: '刪除' }))
    const confirm = screen.getByRole('alertdialog', { name: '確定要刪除這筆職缺？' })
    await user.click(within(confirm).getByRole('button', { name: '確定刪除' }))

    await waitFor(() =>
      expect(
        within(screen.getByRole('list', { name: '地圖標記', hidden: true }))
          .getAllByRole('button', { hidden: true })
          .map((marker) => marker.textContent),
      ).toEqual(['標記 咖啡師（正職）']),
    )
  })
})
