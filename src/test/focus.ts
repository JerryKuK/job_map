// 檢查彈出視窗的焦點鎖定
import type { UserEvent } from '@testing-library/user-event'
import { expect } from 'vitest'

/** 往前、往後各按多次 Tab，焦點始終停在 container 內（次數多於其中可聚焦元素，確保會繞回） */
export async function expectFocusTrappedIn(user: UserEvent, container: HTMLElement, presses = 30) {
  for (let i = 0; i < presses; i += 1) {
    await user.tab()
    expect(container).toContainElement(document.activeElement as HTMLElement)
  }
  for (let i = 0; i < presses; i += 1) {
    await user.tab({ shift: true })
    expect(container).toContainElement(document.activeElement as HTMLElement)
  }
}
