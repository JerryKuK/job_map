import { screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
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

/** 我的位置在台北車站；台北 101 旁另有一筆職缺（相距約 5.2 公里，預設搜尋範圍外） */
const jobsNearBoth = () =>
  givenMockJobs([
    makeJob({ id: 'a', title: '101 旁的職缺', location: northOf(TAIPEI_101, -0.5) }),
    makeJob({ id: 'b', title: '台北車站旁的職缺', location: northOfDefaultLocation(1) }),
  ])

async function startAtTaipeiStation(): Promise<UserEvent> {
  jobsNearBoth()
  renderApp()
  const user = userEvent.setup()
  await within(fakeMap()).findByText('地圖中心 25.0478,121.5170')
  expect(await listedTitles()).toEqual(['台北車站旁的職缺'])
  return user
}

describe('搜尋此區域', () => {
  it('還沒拖曳地圖時沒有「搜尋此區域」按鈕', async () => {
    await startAtTaipeiStation()

    expect(screen.queryByRole('button', { name: '搜尋此區域' })).not.toBeInTheDocument()
  })

  it('只拖曳地圖而未按下按鈕時，搜尋中心、清單與標記維持不變', async () => {
    const user = await startAtTaipeiStation()

    await dragFakeMapTo(user, TAIPEI_101)

    expect(screen.getByRole('button', { name: '搜尋此區域' })).toBeInTheDocument()
    expect(
      within(fakeMap()).getByText('搜尋範圍圓 圓心 25.0478,121.5170 半徑 5 公里'),
    ).toBeInTheDocument()
    expect(await listedTitles()).toEqual(['台北車站旁的職缺'])
    expect(
      within(fakeMap()).getByRole('button', { name: /標記 台北車站旁的職缺/ }),
    ).toBeInTheDocument()
  })

  it('按下「搜尋此區域」後，搜尋中心換成地圖中心，搜尋範圍圓跟著移動，按鈕消失', async () => {
    const user = await startAtTaipeiStation()
    await dragFakeMapTo(user, TAIPEI_101)

    await user.click(screen.getByRole('button', { name: '搜尋此區域' }))

    expect(
      within(fakeMap()).getByText('搜尋範圍圓 圓心 25.0330,121.5654 半徑 5 公里'),
    ).toBeInTheDocument()
    await waitFor(async () => expect(await listedTitles()).toEqual(['101 旁的職缺']))
    expect(screen.getByText(/地圖中心周邊 5 公里內的職缺/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '搜尋此區域' })).not.toBeInTheDocument()
  })

  it('換到地圖中心後按「回到我的位置」，搜尋中心換回我的位置', async () => {
    const user = await startAtTaipeiStation()
    await dragFakeMapTo(user, TAIPEI_101)
    await user.click(screen.getByRole('button', { name: '搜尋此區域' }))
    await waitFor(async () => expect(await listedTitles()).toEqual(['101 旁的職缺']))

    await user.click(screen.getByRole('button', { name: '回到我的位置' }))

    expect(await within(fakeMap()).findByText('地圖中心 25.0478,121.5170')).toBeInTheDocument()
    await waitFor(async () => expect(await listedTitles()).toEqual(['台北車站旁的職缺']))
    expect(screen.getByText(/我的位置周邊/)).toBeInTheDocument()
  })

  it('拖曳後改按「回到我的位置」，「搜尋此區域」按鈕消失', async () => {
    const user = await startAtTaipeiStation()
    await dragFakeMapTo(user, TAIPEI_101)

    await user.click(screen.getByRole('button', { name: '回到我的位置' }))

    await waitFor(() =>
      expect(screen.queryByRole('button', { name: '搜尋此區域' })).not.toBeInTheDocument(),
    )
  })
})
