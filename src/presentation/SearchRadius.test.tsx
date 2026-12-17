import { fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { makeJob, northOfDefaultLocation } from '../test/job-fixtures'
import { givenMockJobs } from '../test/mock-api'
import { givenStoredSearchPreferences } from '../test/browser-storage'
import { renderApp } from '../test/render-app'

function slider() {
  return screen.getByRole('slider', { name: '搜尋範圍' })
}

/** 拖動滑桿到指定公里數（jsdom 的 range input 只能以 change 事件模擬） */
function setRadius(km: number) {
  fireEvent.change(slider(), { target: { value: String(km) } })
}

async function listedTitles(): Promise<string[]> {
  const list = await screen.findByRole('list', { name: '職缺清單' })
  return within(list)
    .getAllByRole('listitem')
    .map((item) => within(item).getByRole('heading').textContent ?? '')
}

describe('搜尋範圍滑桿', () => {
  it('範圍 1 到 30 公里、每格 1 公里，預設 5 公里並顯示目前公里數', () => {
    renderApp()

    expect(slider()).toHaveAttribute('min', '1')
    expect(slider()).toHaveAttribute('max', '30')
    expect(slider()).toHaveAttribute('step', '1')
    expect(slider()).toHaveValue('5')
    expect(screen.getByText('5 公里', { selector: 'output' })).toBeInTheDocument()
  })

  it('放大搜尋範圍後，清單隨即列出新範圍內的職缺', async () => {
    givenMockJobs([
      makeJob({ id: 'near', title: '近的職缺', location: northOfDefaultLocation(3) }),
      makeJob({ id: 'mid', title: '十公里的職缺', location: northOfDefaultLocation(10) }),
      makeJob({ id: 'far', title: '太遠的職缺', location: northOfDefaultLocation(13) }),
    ])
    renderApp()
    expect(await listedTitles()).toEqual(['近的職缺'])

    setRadius(12)

    expect(screen.getByText('12 公里', { selector: 'output' })).toBeInTheDocument()
    expect(await listedTitles()).toEqual(['近的職缺', '十公里的職缺'])
  })

  it('最小 1 公里時只列出 1 公里內的職缺', async () => {
    givenMockJobs([
      makeJob({ id: 'in', title: '0.8 公里的職缺', location: northOfDefaultLocation(0.8) }),
      makeJob({ id: 'out', title: '1.2 公里的職缺', location: northOfDefaultLocation(1.2) }),
    ])
    renderApp()
    expect(await listedTitles()).toEqual(['0.8 公里的職缺', '1.2 公里的職缺'])

    setRadius(1)

    expect(screen.getByText('1 公里', { selector: 'output' })).toBeInTheDocument()
    expect(await listedTitles()).toEqual(['0.8 公里的職缺'])
  })

  it('最大 30 公里時列出 30 公里內的職缺，超過的不列出', async () => {
    givenMockJobs([
      makeJob({ id: 'in', title: '29.5 公里的職缺', location: northOfDefaultLocation(29.5) }),
      makeJob({ id: 'out', title: '30.5 公里的職缺', location: northOfDefaultLocation(30.5) }),
    ])
    renderApp()
    expect(await screen.findByText('查無職缺')).toBeInTheDocument()

    setRadius(30)

    expect(await listedTitles()).toEqual(['29.5 公里的職缺'])
  })

  it('調整後的搜尋範圍在重新整理後仍然保留', async () => {
    givenMockJobs([
      makeJob({ id: 'near', title: '近的職缺', location: northOfDefaultLocation(3) }),
      makeJob({ id: 'mid', title: '十公里的職缺', location: northOfDefaultLocation(10) }),
    ])
    const firstVisit = renderApp()
    setRadius(12)
    firstVisit.unmount()

    renderApp()

    expect(slider()).toHaveValue('12')
    expect(screen.getByText('12 公里', { selector: 'output' })).toBeInTheDocument()
    expect(await listedTitles()).toEqual(['近的職缺', '十公里的職缺'])
  })

  it.each(['abc', '{"radiusKm":99}', '{"radiusKm":0}', '{"radiusKm":7.5}'])(
    '瀏覽器中保存的值 %s 不合法時回到預設 5 公里',
    (stored) => {
      givenStoredSearchPreferences(stored)

      renderApp()

      expect(slider()).toHaveValue('5')
    },
  )
})
