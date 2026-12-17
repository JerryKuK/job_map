import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { failed, fakeGeolocation, located } from '../test/fake-geolocation'
import { dragFakeMapTo } from '../test/fake-map-actions'
import { makeJob, northOf, northOfDefaultLocation, TAIPEI_101 } from '../test/job-fixtures'
import { givenMockJobs } from '../test/mock-api'
import { renderApp } from '../test/render-app'

async function listedTitles(): Promise<string[]> {
  const list = await screen.findByRole('list', { name: '職缺清單' })
  return within(list)
    .getAllByRole('listitem')
    .map((item) => within(item).getByRole('heading').textContent ?? '')
}

function fakeMap() {
  return screen.getByRole('region', { name: '假地圖' })
}

/** 假地圖到目前為止移到搜尋範圍（以搜尋中心為中心、容納整個搜尋範圍圓）的次數 */
function searchAreaFits() {
  const text = within(fakeMap()).getByText(/^移到搜尋範圍 \d+ 次$/).textContent ?? ''
  return Number(/\d+/.exec(text)?.[0])
}

const jobsNearBoth = () =>
  givenMockJobs([
    makeJob({ id: 'a', title: '101 旁的職缺', location: northOf(TAIPEI_101, -0.5) }),
    makeJob({ id: 'b', title: '台北車站旁的職缺', location: northOfDefaultLocation(1) }),
  ])

describe('我的位置', () => {
  it('進入網頁時定位成功，以我的位置作為搜尋中心', async () => {
    jobsNearBoth()
    renderApp({ geolocation: fakeGeolocation(located(TAIPEI_101)) })

    expect(await within(fakeMap()).findByText('地圖中心 25.0330,121.5654')).toBeInTheDocument()
    expect(await listedTitles()).toEqual(['101 旁的職缺'])
  })

  it.each([
    { reason: 'denied', description: '拒絕定位', message: '你沒有允許定位' },
    { reason: 'unsupported', description: '瀏覽器不支援定位', message: '這個瀏覽器不支援定位' },
  ] as const)(
    '$description，以預設位置（台北車站）作為搜尋中心並提示不是實際位置',
    async ({ reason, message }) => {
      jobsNearBoth()
      renderApp({ geolocation: fakeGeolocation(failed(reason)) })

      const notice = await screen.findByRole('status', { name: '預設位置提示' })
      expect(notice).toHaveTextContent(message)
      expect(notice).toHaveTextContent('目前以台北車站作為搜尋中心，不是你的實際位置')
      expect(within(fakeMap()).getByText('地圖中心 25.0478,121.5170')).toBeInTheDocument()
      expect(await listedTitles()).toEqual(['台北車站旁的職缺'])
    },
  )

  it('地圖上以獨立於職缺標記的標示呈現我的位置', async () => {
    jobsNearBoth()
    renderApp({ geolocation: fakeGeolocation(located(TAIPEI_101)) })

    const map = fakeMap()
    expect(await within(map).findByText('我的位置標示 25.0330,121.5654')).toBeInTheDocument()
    const markers = within(map).getByRole('list', { name: '地圖標記' })
    expect(within(markers).queryByText(/我的位置/)).not.toBeInTheDocument()
  })

  it('無法取得我的位置時，地圖上沒有我的位置標示', async () => {
    renderApp({ geolocation: fakeGeolocation(failed('denied')) })

    await screen.findByRole('status', { name: '預設位置提示' })
    expect(within(fakeMap()).queryByText(/我的位置標示/)).not.toBeInTheDocument()
  })

  it('按「回到我的位置」重新定位，成功後搜尋中心換回我的位置並讓地圖移過去', async () => {
    jobsNearBoth()
    renderApp({ geolocation: fakeGeolocation(failed('unavailable'), located(TAIPEI_101)) })
    const user = userEvent.setup()
    await screen.findByRole('status', { name: '預設位置提示' })
    expect(await listedTitles()).toEqual(['台北車站旁的職缺'])

    await user.click(screen.getByRole('button', { name: '回到我的位置' }))

    expect(await within(fakeMap()).findByText('地圖中心 25.0330,121.5654')).toBeInTheDocument()
    expect(within(fakeMap()).getByText('我的位置標示 25.0330,121.5654')).toBeInTheDocument()
    expect(screen.queryByRole('status', { name: '預設位置提示' })).not.toBeInTheDocument()
    await waitFor(async () => expect(await listedTitles()).toEqual(['101 旁的職缺']))
  })

  it('拖走地圖後按「回到我的位置」，即使位置沒變，地圖也移回搜尋範圍', async () => {
    jobsNearBoth()
    renderApp()
    const user = userEvent.setup()
    expect(await listedTitles()).toEqual(['台北車站旁的職缺'])
    const fitsBefore = searchAreaFits()

    await dragFakeMapTo(user, TAIPEI_101)
    await user.click(screen.getByRole('button', { name: '回到我的位置' }))

    await waitFor(() => expect(searchAreaFits()).toBe(fitsBefore + 1))
    expect(within(fakeMap()).getByText('地圖中心 25.0478,121.5170')).toBeInTheDocument()
  })

  it('按「回到我的位置」仍無法定位時，維持預設位置並繼續提示', async () => {
    renderApp({ geolocation: fakeGeolocation(failed('denied')) })
    const user = userEvent.setup()
    await screen.findByRole('status', { name: '預設位置提示' })

    await user.click(screen.getByRole('button', { name: '回到我的位置' }))

    expect(await screen.findByRole('status', { name: '預設位置提示' })).toHaveTextContent(
      '你沒有允許定位',
    )
    expect(within(fakeMap()).getByText('地圖中心 25.0478,121.5170')).toBeInTheDocument()
  })

  it('搜尋中心不保存：重新整理後重新定位，回到我的位置', async () => {
    jobsNearBoth()
    const firstVisit = renderApp({ geolocation: fakeGeolocation(failed('unavailable')) })
    await screen.findByRole('status', { name: '預設位置提示' })
    firstVisit.unmount()

    renderApp({ geolocation: fakeGeolocation(located(TAIPEI_101)) })

    expect(await within(fakeMap()).findByText('地圖中心 25.0330,121.5654')).toBeInTheDocument()
    expect(await listedTitles()).toEqual(['101 旁的職缺'])
  })

  it('定位成功時不顯示預設位置提示', async () => {
    jobsNearBoth()
    renderApp({ geolocation: fakeGeolocation(located(TAIPEI_101)) })

    await within(fakeMap()).findByText('地圖中心 25.0330,121.5654')
    expect(screen.queryByRole('status', { name: '預設位置提示' })).not.toBeInTheDocument()
  })
})
