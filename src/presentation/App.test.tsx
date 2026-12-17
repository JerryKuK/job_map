import { screen, waitForElementToBeRemoved, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { givenMockJobs, setMockApiDelay } from '../test/mock-api'
import { makeJob, northOfDefaultLocation } from '../test/job-fixtures'
import { renderApp } from '../test/render-app'

describe('首頁', () => {
  it('顯示繁體中文的 JobMap 標題', () => {
    renderApp()

    expect(screen.getByRole('heading', { level: 1, name: 'JobMap 地圖找工作' })).toBeInTheDocument()
  })
})

describe('職缺清單', () => {
  it('資料載入時顯示載入中的畫面，載入完成後顯示清單', async () => {
    setMockApiDelay(50)
    givenMockJobs([makeJob({ id: 'a', location: northOfDefaultLocation(1) })])
    renderApp()

    const loading = screen.getByRole('status', { name: '載入中' })
    expect(loading).toBeInTheDocument()

    await waitForElementToBeRemoved(loading)
    expect(screen.getByRole('list', { name: '職缺清單' })).toBeInTheDocument()
  })

  it('以台北車站為搜尋中心，列出 5 公里內的職缺並依距離由近到遠排序', async () => {
    givenMockJobs([
      makeJob({
        id: 'c',
        title: '咖啡師',
        location: northOfDefaultLocation(4.2),
        employmentTypes: ['partTime'],
      }),
      makeJob({ id: 'x', title: '太遠的職缺', location: northOfDefaultLocation(5.3) }),
      makeJob({ id: 'a', title: '前端工程師', location: northOfDefaultLocation(0.36) }),
      makeJob({
        id: 'b',
        title: '門市店長',
        location: northOfDefaultLocation(2),
        employmentTypes: ['fullTime', 'partTime'],
      }),
    ])
    renderApp()

    const list = await screen.findByRole('list', { name: '職缺清單' })
    const items = within(list).getAllByRole('listitem')

    expect(items.map((item) => within(item).getByRole('heading').textContent)).toEqual([
      '前端工程師',
      '門市店長',
      '咖啡師',
    ])
    expect(items.map((item) => within(item).getByText(/公里$/).textContent)).toEqual([
      '0.4 公里',
      '2.0 公里',
      '4.2 公里',
    ])
  })

  it('每一筆顯示職稱、公司名稱、僱用類型、薪資與距離', async () => {
    givenMockJobs([
      makeJob({
        id: 'b',
        title: '門市店長',
        companyName: '大安餐飲有限公司',
        location: northOfDefaultLocation(1.26),
        employmentTypes: ['fullTime', 'partTime'],
      }),
    ])
    renderApp()

    const item = within(await screen.findByRole('list', { name: '職缺清單' })).getByRole('listitem')

    expect(within(item).getByRole('heading', { name: '門市店長' })).toBeInTheDocument()
    expect(within(item).getByText('大安餐飲有限公司')).toBeInTheDocument()
    expect(within(item).getByText('正職')).toBeInTheDocument()
    expect(within(item).getByText('打工')).toBeInTheDocument()
    expect(within(item).getByText('月薪 32,000–45,000 元')).toBeInTheDocument()
    expect(within(item).getByText('時薪 190–220 元')).toBeInTheDocument()
    expect(within(item).getByText('1.3 公里')).toBeInTheDocument()
  })

  it('搜尋範圍內沒有職缺時顯示「查無職缺」', async () => {
    givenMockJobs([makeJob({ id: 'far', location: northOfDefaultLocation(12) })])
    renderApp()

    expect(await screen.findByText('查無職缺')).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: '職缺清單' })).not.toBeInTheDocument()
  })
})
