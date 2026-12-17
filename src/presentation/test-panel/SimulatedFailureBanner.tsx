import { isSimulatingFailure } from '../../application/failure-simulation'
import { useFailureSimulation } from './failure-simulation-context'

/**
 * 任一失敗設定生效期間，在畫面頂端正中顯示「模擬失敗中」，提醒測試者不是程式壞了。
 * 不攔截點擊（pointer-events-none），手機版也不會擋住底下的地址搜尋框等操作；
 * 疊在所有彈出視窗（含 z-[60] 的確認框）之上，手機版全螢幕表單開著時也看得到。
 */
export function SimulatedFailureBanner() {
  const { settings } = useFailureSimulation()
  if (!isSimulatingFailure(settings)) return null
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[70] flex justify-center">
      <p
        role="status"
        className="rounded-b-md bg-amber-500 px-3 py-0.5 text-xs font-semibold text-white shadow"
      >
        模擬失敗中
      </p>
    </div>
  )
}
