import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import type { AddressSuggestion, ResolvedAddress } from '../../application/address-search'
import { useBrowserServices } from '../browser-services'

/** 停止輸入多久後才查詢建議（毫秒），避免每打一個字就呼叫一次 API */
const SUGGEST_DEBOUNCE_MS = 250

const SUGGEST_ERROR =
  '無法取得地址建議。請檢查網路連線；若持續發生，請確認 Google Maps 金鑰已啟用 Places API (New)。'
const RESOLVE_ERROR = '無法取得這個地址的位置，請再試一次或改選其他建議。'
const MISSING_API_KEY = '未設定 Google Maps 金鑰，無法搜尋地址。'

export interface AddressSearchBoxProps {
  /** 欄位名稱，也是輸入框的無障礙名稱 */
  readonly label: string
  /** 選取建議並取得座標後呼叫 */
  readonly onSelect: (address: ResolvedAddress) => void
  /** 使用者在框內打字時呼叫（選取建議後填回的地址不算）；表單用來讓先前選取的地址失效 */
  readonly onTextChange?: (text: string) => void
  readonly placeholder?: string
  /** 初始文字（例如編輯職缺時帶入原本的地址） */
  readonly defaultValue?: string
  /** 只保留無障礙名稱、不顯示欄位名稱（疊在地圖上時使用） */
  readonly hideLabel?: boolean
  /** 表單驗證失敗時標示為錯誤，並以 describedBy 指向錯誤訊息 */
  readonly invalid?: boolean
  readonly describedBy?: string
  /** 外部正在更新這個框的地址（例如表單拖動圖釘後反查地址）時標示為忙碌中 */
  readonly busy?: boolean
  /** 未設定 Google Maps 金鑰而無法使用時的說明；表單用來補充「無法新增或更改職缺地點」 */
  readonly missingApiKeyMessage?: string
}

/**
 * 可重用的地址搜尋框：輸入時顯示地址建議，選取後回傳格式化地址與座標。
 * 地址建議來自 BrowserServices 的 addressSearch；失敗時在框下方顯示錯誤，不往外拋。
 */
export function AddressSearchBox({
  label,
  onSelect,
  onTextChange,
  placeholder,
  defaultValue = '',
  hideLabel = false,
  invalid = false,
  describedBy,
  busy = false,
  missingApiKeyMessage = MISSING_API_KEY,
}: AddressSearchBoxProps) {
  const { addressSearch } = useBrowserServices()
  const id = useId()
  const inputId = `${id}-input`
  const listboxId = `${id}-listbox`
  const errorId = `${id}-error`
  const unavailableId = `${id}-unavailable`
  const unavailable = addressSearch.availability === 'missingApiKey'

  const [text, setText] = useState(defaultValue)
  // 要查詢建議的文字；只在使用者輸入時設定，選取建議後填回的地址不會再觸發查詢
  const [query, setQuery] = useState('')
  const [suggestions, setSuggestions] = useState<readonly AddressSuggestion[]>([])
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const [error, setError] = useState<string | null>(null)
  const [resolving, setResolving] = useState(false)
  // 只採用最後一次請求的結果，較早送出、較晚回來的直接忽略
  const latestRequest = useRef(0)

  useEffect(() => {
    const input = query.trim()
    if (input === '') return
    const request = ++latestRequest.current
    const timer = setTimeout(() => {
      addressSearch.suggest(input).then(
        (result) => {
          if (request !== latestRequest.current) return
          setSuggestions(result)
          setActiveIndex(-1)
          setOpen(true)
        },
        () => {
          if (request !== latestRequest.current) return
          setSuggestions([])
          setOpen(false)
          setError(SUGGEST_ERROR)
        },
      )
    }, SUGGEST_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [addressSearch, query])

  const changeText = (value: string) => {
    setText(value)
    setQuery(value)
    setError(null)
    onTextChange?.(value)
    if (value.trim() === '') {
      latestRequest.current += 1
      setSuggestions([])
      setOpen(false)
    }
  }

  const select = (suggestion: AddressSuggestion) => {
    const request = ++latestRequest.current
    setOpen(false)
    setResolving(true)
    setText(suggestion.text)
    addressSearch.resolve(suggestion).then(
      (resolved) => {
        if (request !== latestRequest.current) return
        setResolving(false)
        setText(resolved.address)
        setSuggestions([])
        onSelect(resolved)
      },
      () => {
        if (request !== latestRequest.current) return
        setResolving(false)
        setError(RESOLVE_ERROR)
      },
    )
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      setOpen(false)
      return
    }
    if (suggestions.length === 0) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setOpen(true)
      const step = event.key === 'ArrowDown' ? 1 : -1
      setActiveIndex((index) => (index + step + suggestions.length) % suggestions.length)
    } else if (event.key === 'Enter' && open && activeIndex >= 0) {
      // 清單開著時 Enter 是選取建議，不送出外層表單
      event.preventDefault()
      select(suggestions[activeIndex])
    }
  }

  const showList = open && query.trim() !== ''
  const optionId = (index: number) => `${id}-option-${index}`
  const describedByIds = [
    describedBy,
    unavailable ? unavailableId : undefined,
    error ? errorId : undefined,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className="relative w-full">
      <label htmlFor={inputId} className={hideLabel ? 'sr-only' : 'mb-1 block text-sm font-medium'}>
        {label}
      </label>
      <input
        id={inputId}
        type="text"
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={listboxId}
        aria-activedescendant={showList && activeIndex >= 0 ? optionId(activeIndex) : undefined}
        aria-invalid={invalid || undefined}
        aria-describedby={describedByIds || undefined}
        aria-busy={resolving || busy}
        value={text}
        placeholder={placeholder}
        // 沒有金鑰時一定搜不到，直接停用並在下方說明原因
        disabled={unavailable}
        onChange={(event) => changeText(event.target.value)}
        onKeyDown={handleKeyDown}
        onFocus={() => suggestions.length > 0 && setOpen(true)}
        onBlur={() => setOpen(false)}
        className={`w-full rounded-lg border bg-white px-3 py-2 text-sm shadow-md outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-100 ${
          invalid
            ? 'border-red-400 focus:ring-red-200'
            : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-200'
        }`}
      />
      {showList && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label="地址建議"
          className="absolute inset-x-0 top-full z-20 mt-1 max-h-64 overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 text-sm shadow-lg"
        >
          {suggestions.length === 0 && (
            <li role="presentation" className="px-3 py-2 text-slate-500">
              找不到符合的地址
            </li>
          )}
          {suggestions.map((suggestion, index) => (
            <li
              key={suggestion.id}
              id={optionId(index)}
              role="option"
              aria-selected={index === activeIndex}
              // 按下時不讓輸入框失焦，否則清單會在 click 之前關掉
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => select(suggestion)}
              onMouseEnter={() => setActiveIndex(index)}
              className={`cursor-pointer px-3 py-2 ${index === activeIndex ? 'bg-emerald-50' : ''}`}
            >
              {suggestion.text}
            </li>
          ))}
        </ul>
      )}
      {unavailable && (
        <p
          id={unavailableId}
          className="mt-1 rounded-md bg-white/95 px-2 py-1 text-xs text-amber-800 shadow"
        >
          {missingApiKeyMessage}
        </p>
      )}
      {error && (
        <p
          id={errorId}
          role="alert"
          className="mt-1 rounded-md bg-white/95 px-2 py-1 text-xs text-red-700 shadow"
        >
          {error}
        </p>
      )}
    </div>
  )
}
