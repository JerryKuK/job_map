// 職缺在畫面上的文字格式
import type { SalaryKind, SalaryRange } from '../../domain/job'
import { SALARY_KIND_LABELS } from '../employment-type-display'

const numberFormat = new Intl.NumberFormat('zh-TW')

/** 例：月薪 32,000–45,000 元；最低與最高相同時只顯示一個數字 */
export function formatSalaryRange(kind: SalaryKind, range: SalaryRange): string {
  const amount =
    range.min === range.max
      ? numberFormat.format(range.min)
      : `${numberFormat.format(range.min)}–${numberFormat.format(range.max)}`
  return `${SALARY_KIND_LABELS[kind]} ${amount} 元`
}

const postedAtFormat = new Intl.DateTimeFormat('zh-TW', {
  timeZone: 'Asia/Taipei',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

/** 刊登時間，一律以台北時間顯示；例：2026/12/01 09:00 */
export function formatPostedAt(isoDateTime: string): string {
  const parts = Object.fromEntries(
    postedAtFormat.formatToParts(new Date(isoDateTime)).map((part) => [part.type, part.value]),
  )
  return `${parts.year}/${parts.month}/${parts.day} ${parts.hour}:${parts.minute}`
}

/** 例：1.3 公里（四捨五入到小數一位） */
export function formatDistance(km: number): string {
  return `${km.toFixed(1)} 公里`
}
