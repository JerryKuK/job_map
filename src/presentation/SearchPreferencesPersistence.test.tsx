import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { givenStoredSearchPreferences } from '../test/browser-storage'
import { makeJob, northOfDefaultLocation } from '../test/job-fixtures'
import { givenMockJobs } from '../test/mock-api'
import { renderApp } from '../test/render-app'

function givenJobs() {
  givenMockJobs([
    makeJob({ id: 'f1', title: '近的正職', location: northOfDefaultLocation(1) }),
    makeJob({
      id: 'p1',
      title: '近的打工',
      location: northOfDefaultLocation(2),
      employmentTypes: ['partTime'],
    }),
    makeJob({
      id: 'p2',
      title: '十公里的打工',
      location: northOfDefaultLocation(10),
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

describe('搜尋偏好保存在瀏覽器中', () => {
  it('目前所在的分頁在重新整理後仍然保留', async () => {
    const user = userEvent.setup()
    givenJobs()
    const firstVisit = renderApp()
    await user.click(screen.getByRole('tab', { name: /^打工/ }))
    firstVisit.unmount()

    renderApp()

    expect(screen.getByRole('tab', { name: /^打工/ })).toHaveAttribute('aria-selected', 'true')
    expect(await listedTitles()).toEqual(['近的打工'])
  })

  it('搜尋範圍與分頁同時保留，且調整其中一個不會覆蓋另一個', async () => {
    const user = userEvent.setup()
    givenJobs()
    const firstVisit = renderApp()
    await user.click(screen.getByRole('tab', { name: /^打工/ }))
    fireEvent.change(screen.getByRole('slider', { name: '搜尋範圍' }), {
      target: { value: '12' },
    })
    firstVisit.unmount()

    renderApp()

    expect(screen.getByRole('slider', { name: '搜尋範圍' })).toHaveValue('12')
    expect(screen.getByRole('tab', { name: /^打工/ })).toHaveAttribute('aria-selected', 'true')
    expect(await listedTitles()).toEqual(['近的打工', '十公里的打工'])
  })

  it('保存的分頁不合法時回到全部，合法的搜尋範圍照樣沿用', async () => {
    givenJobs()
    givenStoredSearchPreferences('{"radiusKm":12,"employmentFilter":"intern"}')

    renderApp()

    expect(screen.getByRole('tab', { name: /^全部/ })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('slider', { name: '搜尋範圍' })).toHaveValue('12')
    expect(await listedTitles()).toEqual(['近的正職', '近的打工', '十公里的打工'])
  })

  it('調整搜尋範圍後，分頁筆數隨即更新', async () => {
    givenJobs()
    renderApp()
    expect(await screen.findByRole('tab', { name: '打工 1' })).toBeInTheDocument()

    fireEvent.change(screen.getByRole('slider', { name: '搜尋範圍' }), {
      target: { value: '12' },
    })

    expect(await screen.findByRole('tab', { name: '打工 2' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: '全部 3' })).toBeInTheDocument()
  })
})
