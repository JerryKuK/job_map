import { useId, useState } from 'react'
import {
  READ_FAILURE_MODES,
  WRITE_FAILURE_MODES,
  type ReadFailureMode,
  type WriteFailureMode,
} from '../../application/failure-simulation'
import { useFailureSimulation } from './failure-simulation-context'
import { TestPanelSection } from './TestPanelSection'

const MODE_LABELS: Record<ReadFailureMode, string> = {
  normal: '正常',
  serverError: '伺服器錯誤',
  offline: '斷線',
  timeout: '逾時',
  malformed: '格式錯誤',
}

const fieldClassName =
  'w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800'

interface ModeSelectProps<Mode extends ReadFailureMode> {
  readonly label: string
  readonly modes: readonly Mode[]
  readonly value: Mode
  readonly onChange: (mode: Mode) => void
}

function ModeSelect<Mode extends ReadFailureMode>({
  label,
  modes,
  value,
  onChange,
}: ModeSelectProps<Mode>) {
  const id = useId()
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-xs font-medium text-slate-600">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value as Mode)}
        className={fieldClassName}
      >
        {modes.map((mode) => (
          <option key={mode} value={mode}>
            {MODE_LABELS[mode]}
          </option>
        ))}
      </select>
    </div>
  )
}

/** 延遲毫秒數：輸入中允許暫時空白，只有合法的非負整數才寫入設定 */
function DelayInput({ value, onChange }: { value: number; onChange: (ms: number) => void }) {
  const id = useId()
  const [text, setText] = useState(String(value))
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-xs font-medium text-slate-600">
        延遲（毫秒）
      </label>
      <input
        id={id}
        type="number"
        min={0}
        step={100}
        inputMode="numeric"
        value={text}
        onChange={(event) => {
          setText(event.target.value)
          const ms = Number(event.target.value)
          if (event.target.value.trim() !== '' && Number.isInteger(ms) && ms >= 0) onChange(ms)
        }}
        onBlur={() => setText(String(value))}
        className={fieldClassName}
      />
    </div>
  )
}

/**
 * 測試面板的失敗設定：讀取與寫入各自選擇回應方式，以及模擬 API 的延遲。
 * 選定後持續生效直到改回正常；設定只存在記憶體，重新整理即還原。
 */
export function FailureSettingsSection() {
  const { settings, update } = useFailureSimulation()
  return (
    <TestPanelSection title="模擬 API">
      <p className="text-xs text-slate-500">
        讀取影響載入職缺，寫入影響新增、編輯、刪除與重設資料。重新整理後還原成預設。
      </p>
      <div className="grid grid-cols-2 gap-2">
        <ModeSelect<ReadFailureMode>
          label="讀取"
          modes={READ_FAILURE_MODES}
          value={settings.read}
          onChange={(read) => update({ read })}
        />
        <ModeSelect<WriteFailureMode>
          label="寫入"
          modes={WRITE_FAILURE_MODES}
          value={settings.write}
          onChange={(write) => update({ write })}
        />
      </div>
      <DelayInput value={settings.delayMs} onChange={(delayMs) => update({ delayMs })} />
    </TestPanelSection>
  )
}
