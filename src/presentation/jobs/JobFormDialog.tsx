import { Fragment, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import type { Coordinates } from '../../domain/coordinates'
import { EMPLOYMENT_TYPES, SALARY_KIND_OF, type JobDraft, type SalaryKind } from '../../domain/job'
import { AddressSearchBox } from '../address/AddressSearchBox'
import { useBrowserServices } from '../browser-services'
import { EMPLOYMENT_TYPE_LABELS, SALARY_KIND_LABELS } from '../employment-type-display'
import { ModalDialog } from '../shared/ModalDialog'
import {
  EMPTY_JOB_FORM_VALUES,
  jobFormValuesFrom,
  SALARY_FIELDS,
  validateJobForm,
  type JobFormErrors,
  type JobFormField,
  type JobFormValues,
} from './job-form'

/** 新增或編輯；決定標題與送出按鈕的文字 */
export type JobFormMode = 'create' | 'edit'

const MODE_TEXT: Record<JobFormMode, { title: string; submit: string; submitting: string }> = {
  create: { title: '新增職缺', submit: '新增', submitting: '新增中…' },
  edit: { title: '編輯職缺', submit: '儲存', submitting: '儲存中…' },
}

const SALARY_UNITS: Record<SalaryKind, string> = { monthly: '元／月', hourly: '元／小時' }

export interface JobFormDialogProps {
  readonly mode: JobFormMode
  /** 帶入的初始內容（編輯時為原本的職缺）；未提供時為空白表單 */
  readonly initialJob?: JobDraft
  /** 驗證通過後呼叫；呼叫端負責送出 API */
  readonly onSubmit: (draft: JobDraft) => void
  /** 送出中：停用送出按鈕 */
  readonly submitting: boolean
  /** 送出失敗的訊息；表單內容保留，可直接重試 */
  readonly submitError: string | null
  readonly onClose: () => void
}

const inputClass = (invalid: boolean) =>
  `w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:ring-2 ${
    invalid
      ? 'border-red-400 focus:ring-red-200'
      : 'border-slate-300 focus:border-emerald-500 focus:ring-emerald-200'
  }`

function FieldError({ id, message }: { id: string; message: string | undefined }) {
  if (!message) return null
  return (
    <p id={id} className="mt-1 text-xs text-red-700">
      {message}
    </p>
  )
}

/**
 * 職缺表單（新增、編輯共用）：桌面版為置中的彈出視窗，手機版為全螢幕頁。
 * 第一次按送出後才顯示欄位錯誤，之後隨輸入即時更新。焦點鎖在表單內。
 * 以 portal 渲染在 body 底下，不受清單面板等層疊環境限制。
 */
export function JobFormDialog({
  mode,
  initialJob,
  onSubmit,
  submitting,
  submitError,
  onClose,
}: JobFormDialogProps) {
  const { LocationPicker, addressSearch } = useBrowserServices()
  const id = useId()
  const headingId = `${id}-heading`
  const fieldId = (field: JobFormField) => `${id}-field-${field}`
  const errorId = (field: JobFormField) => `${id}-field-${field}-error`
  const text = MODE_TEXT[mode]

  const [values, setValues] = useState<JobFormValues>(() =>
    initialJob ? jobFormValuesFrom(initialJob) : EMPTY_JOB_FORM_VALUES,
  )
  const [showErrors, setShowErrors] = useState(false)
  const validation = validateJobForm(values)
  const errors: JobFormErrors = showErrors && !validation.success ? validation.errors : {}

  const update = (patch: Partial<JobFormValues>) =>
    setValues((current) => ({ ...current, ...patch }))

  // 拖動圖釘後正在反查地址的位置；反查成功才連同地址一起寫進表單，地址與座標永遠是一對
  const [pinLookup, setPinLookup] = useState<Coordinates | null>(null)
  const [pinLookupFailed, setPinLookupFailed] = useState(false)
  // 反查到新地址幾次；地址框以它為 key，重建後顯示新地址
  const [pinAddressVersion, setPinAddressVersion] = useState(0)
  // 只採用最後一次拖動的結果，較早送出、較晚回來的直接忽略
  const latestPinLookup = useRef(0)
  // 卸載後讓尚未回來的反查失效
  useEffect(
    () => () => {
      latestPinLookup.current += 1
    },
    [],
  )

  /** 重新選取或修改地址時，放棄還沒回來的圖釘反查，避免它晚到後蓋掉使用者的選擇 */
  const cancelPinLookup = () => {
    latestPinLookup.current += 1
    setPinLookup(null)
    setPinLookupFailed(false)
  }

  function movePin(location: Coordinates) {
    const request = ++latestPinLookup.current
    setPinLookup(location)
    setPinLookupFailed(false)
    addressSearch.addressAt(location).then(
      (address) => {
        if (request !== latestPinLookup.current) return
        setPinLookup(null)
        update({ address, location })
        setPinAddressVersion((version) => version + 1)
      },
      () => {
        if (request !== latestPinLookup.current) return
        // 反查不到或失敗：不採用新位置，圖釘回到拖之前的位置，表單維持可以存檔
        setPinLookup(null)
        setPinLookupFailed(true)
      },
    )
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setShowErrors(true)
    // 圖釘反查還沒回來時不送出：此時表單裡還是拖之前的地址與座標
    if (validation.success && !submitting && !pinLookup) onSubmit(validation.draft)
  }

  /** 文字欄位的共用屬性：標示錯誤並以 aria-describedby 指向錯誤訊息 */
  const describe = (field: JobFormField) => ({
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? errorId(field) : undefined,
  })

  function textField(field: 'title' | 'companyName', label: string) {
    return (
      <div>
        <label htmlFor={fieldId(field)} className="mb-1 block text-sm font-medium">
          {label}
        </label>
        <input
          id={fieldId(field)}
          type="text"
          value={values[field]}
          onChange={(event) => update({ [field]: event.target.value })}
          className={inputClass(Boolean(errors[field]))}
          {...describe(field)}
        />
        <FieldError id={errorId(field)} message={errors[field]} />
      </div>
    )
  }

  function salaryRange(kind: SalaryKind): ReactNode {
    const label = SALARY_KIND_LABELS[kind]
    const unit = SALARY_UNITS[kind]
    const fields = [SALARY_FIELDS[kind].min, SALARY_FIELDS[kind].max]
    return (
      <fieldset className="rounded-lg border border-slate-200 p-3">
        <legend className="px-1 text-sm font-medium">
          {label}區間（新台幣{unit}）
        </legend>
        <div className="grid grid-cols-2 gap-3">
          {fields.map((field, index) => (
            <div key={field}>
              <label htmlFor={fieldId(field)} className="mb-1 block text-xs text-slate-600">
                {label}
                {index === 0 ? '最低' : '最高'}
              </label>
              <input
                id={fieldId(field)}
                type="text"
                inputMode="numeric"
                value={values[field]}
                onChange={(event) => update({ [field]: event.target.value })}
                className={inputClass(Boolean(errors[field]))}
                {...describe(field)}
              />
              <FieldError id={errorId(field)} message={errors[field]} />
            </div>
          ))}
        </div>
      </fieldset>
    )
  }

  return (
    // 刻意不給 onEscape：按 Esc 不關閉，避免誤觸丟掉已輸入的內容，只能按「關閉」或「取消」離開
    <ModalDialog
      layout="fullScreenOnMobile"
      labelledBy={headingId}
      className="flex h-full w-full flex-col bg-white md:h-auto md:max-h-full md:max-w-2xl md:rounded-xl md:shadow-xl"
    >
      <header className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
        <h2 id={headingId} className="text-lg font-bold text-slate-900">
          {text.title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="rounded px-2 py-1 text-sm text-slate-500 hover:bg-slate-100"
        >
          關閉
        </button>
      </header>

      <form noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 text-sm text-slate-800">
          {textField('title', '職稱')}
          {textField('companyName', '公司名稱')}

          <fieldset {...describe('employmentTypes')}>
            <legend className="mb-1 text-sm font-medium">僱用類型（可複選）</legend>
            <div className="flex gap-4">
              {EMPLOYMENT_TYPES.map((type) => (
                <label key={type} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={values[type]}
                    onChange={(event) => update({ [type]: event.target.checked })}
                    className="size-4 accent-emerald-600"
                  />
                  {EMPLOYMENT_TYPE_LABELS[type]}
                </label>
              ))}
            </div>
            <FieldError id={errorId('employmentTypes')} message={errors.employmentTypes} />
          </fieldset>

          {EMPLOYMENT_TYPES.map(
            (type) =>
              values[type] && <Fragment key={type}>{salaryRange(SALARY_KIND_OF[type])}</Fragment>,
          )}

          <div>
            <AddressSearchBox
              key={pinAddressVersion}
              label="地址"
              placeholder="輸入地址並從建議中選取"
              defaultValue={values.address}
              busy={pinLookup !== null}
              onSelect={({ address, location }) => {
                cancelPinLookup()
                update({ address, location })
              }}
              // 選取後又改了文字：先前選的地址與座標失效，需重新選取
              onTextChange={() => {
                cancelPinLookup()
                update({ address: '', location: null })
              }}
              invalid={Boolean(errors.address)}
              describedBy={errors.address ? errorId('address') : undefined}
              missingApiKeyMessage="未設定 Google Maps 金鑰，無法搜尋地址，因此無法新增或更改職缺地點。"
            />
            <FieldError id={errorId('address')} message={errors.address} />
            {values.location && (
              <div className="mt-2">
                <p className="mb-1 text-xs text-slate-500">
                  可拖動圖釘微調職缺位置，地址會換成圖釘所在位置的地址
                </p>
                <div className="h-56 overflow-hidden rounded-lg border border-slate-200">
                  <LocationPicker
                    // 反查期間圖釘先留在拖到的位置；失敗時換回原本的座標，圖釘跟著彈回
                    location={pinLookup ?? values.location}
                    onLocationChange={movePin}
                  />
                </div>
                {pinLookupFailed && (
                  <p role="alert" className="mt-1 text-xs text-red-700">
                    無法取得這個位置的地址，請再試一次
                  </p>
                )}
              </div>
            )}
          </div>

          <div>
            <label htmlFor={fieldId('description')} className="mb-1 block text-sm font-medium">
              描述
            </label>
            <textarea
              id={fieldId('description')}
              rows={4}
              value={values.description}
              onChange={(event) => update({ description: event.target.value })}
              className={inputClass(Boolean(errors.description))}
              {...describe('description')}
            />
            <FieldError id={errorId('description')} message={errors.description} />
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 px-5 py-4">
          {submitError && (
            <p role="alert" className="mr-auto text-sm text-red-700">
              {submitError}
            </p>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100"
          >
            取消
          </button>
          <button
            type="submit"
            disabled={submitting || pinLookup !== null}
            className="rounded-md bg-emerald-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {submitting ? text.submitting : text.submit}
          </button>
        </footer>
      </form>
    </ModalDialog>
  )
}
