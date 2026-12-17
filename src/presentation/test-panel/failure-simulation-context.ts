import { createContext, useContext, useSyncExternalStore } from 'react'
import type { FailureSimulation } from '../../application/failure-simulation'

/** 模擬 API 的失敗設定；由組裝點注入 */
export const FailureSimulationContext = createContext<FailureSimulation | null>(null)

export function useFailureSimulation() {
  const simulation = useContext(FailureSimulationContext)
  if (!simulation) {
    throw new Error('useFailureSimulation 必須在 FailureSimulationContext.Provider 內使用')
  }
  const settings = useSyncExternalStore(simulation.subscribe, simulation.getSettings)
  return { settings, update: simulation.update }
}
