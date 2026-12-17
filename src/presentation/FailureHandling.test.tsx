import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { makeJob, northOfDefaultLocation } from '../test/job-fixtures'
import { givenMockJobs, givenReadFailure } from '../test/mock-api'
import { renderApp } from '../test/render-app'

function givenOneJob() {
  givenMockJobs([makeJob({ id: 'a', title: '前端工程師', location: northOfDefaultLocation(1) })])
}

describe('讀取職缺失敗', () => {
  it('伺服器錯誤時顯示錯誤畫面，改回正常後按「重試」恢復清單', async () => {
    const user = userEvent.setup()
    givenOneJob()
    givenReadFailure('serverError')
    renderApp()

    const error = await screen.findByRole('alert')
    expect(error).toHaveTextContent('伺服器發生錯誤，請稍後再試')

    givenReadFailure('normal')
    await user.click(within(error).getByRole('button', { name: '重試' }))

    const list = await screen.findByRole('list', { name: '職缺清單' })
    expect(within(list).getByRole('heading', { name: '前端工程師' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it.each([
    ['offline', '無法連線，請檢查網路'],
    ['timeout', '連線逾時，請再試一次'],
    ['malformed', '資料格式不正確'],
  ] as const)('%s 時顯示「%s」，重試成功後恢復清單', async (mode, message) => {
    const user = userEvent.setup()
    givenOneJob()
    givenReadFailure(mode)
    // 逾時固定 8 秒；只有逾時情境注入較短的逾時（模擬 API 一樣永不回應）。
    // 其他情境不可縮短：機器忙碌時斷線或格式錯誤的回應可能晚於 50 毫秒，會被誤判成逾時。
    renderApp(mode === 'timeout' ? { timeoutMs: 50 } : {})

    const error = await screen.findByRole('alert')
    expect(error).toHaveTextContent(message)

    givenReadFailure('normal')
    await user.click(within(error).getByRole('button', { name: '重試' }))

    expect(await screen.findByRole('heading', { name: '前端工程師' })).toBeInTheDocument()
  })
})

describe('測試面板的失敗設定', () => {
  async function openTestPanel() {
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: '開啟測試面板' }))
    return { user, panel: screen.getByRole('dialog', { name: '測試面板' }) }
  }

  it('讀取選單可選正常、伺服器錯誤、斷線、逾時、格式錯誤；寫入選單沒有格式錯誤', async () => {
    renderApp()
    const { panel } = await openTestPanel()

    const optionsOf = (name: string) =>
      within(within(panel).getByRole('combobox', { name }))
        .getAllByRole('option')
        .map((option) => option.textContent)
    expect(optionsOf('讀取')).toEqual(['正常', '伺服器錯誤', '斷線', '逾時', '格式錯誤'])
    expect(optionsOf('寫入')).toEqual(['正常', '伺服器錯誤', '斷線', '逾時'])
    expect(within(panel).getByRole('combobox', { name: '讀取' })).toHaveValue('normal')
    expect(within(panel).getByRole('combobox', { name: '寫入' })).toHaveValue('normal')
  })

  it('選定讀取失敗後持續生效並在頂端提示「模擬失敗中」，改回正常後提示消失、重試成功', async () => {
    givenOneJob()
    renderApp()
    await screen.findByRole('heading', { name: '前端工程師' })
    expect(screen.queryByText('模擬失敗中')).not.toBeInTheDocument()

    const { user, panel } = await openTestPanel()
    await user.selectOptions(within(panel).getByRole('combobox', { name: '讀取' }), '伺服器錯誤')
    expect(screen.getByText('模擬失敗中')).toBeInTheDocument()

    // 換分頁會送出新的讀取請求，兩次都失敗（設定持續生效）
    await user.click(screen.getByRole('tab', { name: /^正職/ }))
    expect(await screen.findByText('伺服器發生錯誤，請稍後再試')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '重試' }))
    expect(await screen.findByText('伺服器發生錯誤，請稍後再試')).toBeInTheDocument()

    await user.selectOptions(within(panel).getByRole('combobox', { name: '讀取' }), '正常')
    expect(screen.queryByText('模擬失敗中')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '重試' }))
    expect(await screen.findByRole('heading', { name: '前端工程師' })).toBeInTheDocument()
  })

  it('選定寫入失敗時也提示「模擬失敗中」', async () => {
    renderApp()
    const { user, panel } = await openTestPanel()

    await user.selectOptions(within(panel).getByRole('combobox', { name: '寫入' }), '逾時')

    expect(screen.getByText('模擬失敗中')).toBeInTheDocument()
  })

  it('可調整模擬 API 的延遲毫秒數，之後的請求依新的延遲回應', async () => {
    givenOneJob()
    renderApp()
    await screen.findByRole('heading', { name: '前端工程師' })
    const { user, panel } = await openTestPanel()

    const delayInput = within(panel).getByRole('spinbutton', { name: '延遲（毫秒）' })
    await user.clear(delayInput)
    await user.type(delayInput, '200')
    await user.click(screen.getByRole('tab', { name: /^正職/ }))

    // 測試預設延遲為 0；改成 200 毫秒後，100 毫秒時仍在載入中
    await new Promise((resolve) => setTimeout(resolve, 100))
    expect(screen.getByRole('status', { name: '載入中' })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: '前端工程師' })).toBeInTheDocument()
  })
})
