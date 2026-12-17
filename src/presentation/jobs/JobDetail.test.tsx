import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { makeJob, northOfDefaultLocation } from '../../test/job-fixtures'
import { givenMockJobs } from '../../test/mock-api'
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

  it('按「關閉」會關閉詳情', async () => {
    givenMockJobs([storeManager])
    renderApp()

    const { user, detail } = await openDetail('門市店長')
    await user.click(within(detail).getByRole('button', { name: '關閉' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
