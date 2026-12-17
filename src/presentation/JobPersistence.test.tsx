import { listedTitles } from '../test/screen'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { givenStoredJobs, givenStoredSearchPreferences } from '../test/browser-storage'
import { makeJob, northOfDefaultLocation } from '../test/job-fixtures'
import { givenMockJobs, givenWriteFailure, mockApiJobs } from '../test/mock-api'
import { renderApp } from '../test/render-app'

/** 搜尋範圍 30 公里涵蓋全部初始資料（散布在台北車站 15 公里內），「全部」分頁筆數即為職缺總數 */
function givenWholeAreaSearch() {
  givenStoredSearchPreferences('{"radiusKm":30,"employmentFilter":"all"}')
}

describe('職缺保存在瀏覽器中', () => {
  it('上次保存的職缺在重新整理後沿用，而不是初始資料', async () => {
    givenStoredJobs(
      JSON.stringify([
        makeJob({ id: 's1', title: '上次留下的職缺', location: northOfDefaultLocation(1) }),
      ]),
    )

    renderApp()

    expect(await listedTitles()).toEqual(['上次留下的職缺'])
  })

  it('保存的職缺中有一筆位置超出座標範圍時，整份資料照樣沿用，不會還原成初始資料', async () => {
    // 座標範圍只在寫入時檢查（ADR 0001）：舊資料不符不可讓其他職缺一起消失
    givenStoredJobs(
      JSON.stringify([
        makeJob({ id: 's1', title: '上次留下的職缺', location: northOfDefaultLocation(1) }),
        makeJob({ id: 's2', title: '位置超出範圍的職缺', location: { lat: 95, lng: 121.517 } }),
      ]),
    )

    renderApp()

    expect(await listedTitles()).toEqual(['上次留下的職缺'])
    expect(mockApiJobs().map((job) => job.id)).toEqual(['s1', 's2'])
  })

  it('刪除的職缺在重新整理後不會回來', async () => {
    const user = userEvent.setup()
    givenMockJobs([
      makeJob({ id: 'a', title: '要刪除的職缺', location: northOfDefaultLocation(1) }),
      makeJob({ id: 'b', title: '留下的職缺', location: northOfDefaultLocation(2) }),
    ])
    const firstVisit = renderApp()
    const list = await screen.findByRole('list', { name: '職缺清單' })
    await user.click(within(list).getByRole('button', { name: /要刪除的職缺/ }))
    const detail = await screen.findByRole('dialog', { name: '要刪除的職缺' })
    await user.click(within(detail).getByRole('button', { name: '刪除' }))
    await user.click(screen.getByRole('button', { name: '確定刪除' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    firstVisit.unmount()

    renderApp()

    expect(await listedTitles()).toEqual(['留下的職缺'])
  })

  it.each([
    ['JSON 損壞', '{"jobs": ['],
    ['不是職缺陣列', '{"jobs":[]}'],
    ['職缺缺少必要欄位', '[{"id":"x","title":"只有職稱"}]'],
  ])('保存的資料%s時，自動還原成初始的 100 筆職缺', async (_, raw) => {
    givenWholeAreaSearch()
    givenStoredJobs(raw)

    renderApp()

    expect(await screen.findByRole('tab', { name: '全部 100' })).toBeInTheDocument()
  })
})

describe('重設資料', () => {
  /** 從角落的齒輪按鈕開啟測試面板，按下「重設資料」，回傳確認框 */
  async function startReset() {
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: '開啟測試面板' }))
    const panel = screen.getByRole('dialog', { name: '測試面板' })
    await user.click(within(panel).getByRole('button', { name: '重設資料' }))
    return { user, panel, confirm: screen.getByRole('alertdialog', { name: '確定要重設資料？' }) }
  }

  function givenOnlyUserJobs() {
    givenMockJobs([
      makeJob({ id: 'u1', title: '使用者留下的職缺', location: northOfDefaultLocation(1) }),
    ])
  }

  it('確認框開著時按 Esc 只關確認框，測試面板仍開著；再按一次才關面板', async () => {
    givenOnlyUserJobs()
    renderApp()
    await listedTitles()

    const { user } = await startReset()
    await user.keyboard('{Escape}')

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: '測試面板' })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: '測試面板' })).not.toBeInTheDocument()
  })

  it('確認框說明重設無法復原，取消時職缺不變', async () => {
    givenOnlyUserJobs()
    renderApp()
    expect(await listedTitles()).toEqual(['使用者留下的職缺'])

    const { user, confirm } = await startReset()
    expect(confirm).toHaveTextContent('無法復原')
    await user.click(within(confirm).getByRole('button', { name: '取消' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(await listedTitles()).toEqual(['使用者留下的職缺'])
  })

  it('確認後職缺還原成初始的 100 筆，清單隨即更新', async () => {
    givenWholeAreaSearch()
    givenOnlyUserJobs()
    renderApp()
    expect(await screen.findByRole('tab', { name: '全部 1' })).toBeInTheDocument()

    const { user, confirm } = await startReset()
    await user.click(within(confirm).getByRole('button', { name: '確定重設' }))

    expect(await screen.findByRole('tab', { name: '全部 100' })).toBeInTheDocument()
    expect(await listedTitles()).not.toContain('使用者留下的職缺')
  })

  it('重設資料不影響已保存的搜尋範圍與分頁，重新整理後也一樣', async () => {
    givenStoredSearchPreferences('{"radiusKm":30,"employmentFilter":"partTime"}')
    givenOnlyUserJobs()
    const firstVisit = renderApp()
    await screen.findByRole('tab', { name: '全部 1' })

    const { user, confirm } = await startReset()
    await user.click(within(confirm).getByRole('button', { name: '確定重設' }))
    // 初始資料共有打工 45 筆與兩者皆是 10 筆
    expect(await screen.findByRole('tab', { name: '打工 55' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /^打工/ })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('slider', { name: '搜尋範圍' })).toHaveValue('30')
    firstVisit.unmount()

    renderApp()

    expect(screen.getByRole('tab', { name: /^打工/ })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('slider', { name: '搜尋範圍' })).toHaveValue('30')
    expect(await screen.findByRole('tab', { name: '全部 100' })).toBeInTheDocument()
  })

  it('重設失敗時依失敗種類顯示錯誤，職缺不變', async () => {
    givenWriteFailure('offline')
    givenOnlyUserJobs()
    renderApp()
    expect(await listedTitles()).toEqual(['使用者留下的職缺'])

    const { user, panel, confirm } = await startReset()
    await user.click(within(confirm).getByRole('button', { name: '確定重設' }))

    expect(await within(panel).findByRole('alert')).toHaveTextContent(
      '重設失敗：無法連線，請檢查網路',
    )
    expect(await listedTitles()).toEqual(['使用者留下的職缺'])
  })
})
