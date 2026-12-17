// 職缺在畫面上的文字格式
import type { EmploymentType, SalaryRange } from '../../domain/job'

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  fullTime: '正職',
  partTime: '打工',
}

const numberFormat = new Intl.NumberFormat('zh-TW')

/** 例：月薪 32,000–45,000 元；最低與最高相同時只顯示一個數字 */
export function formatSalaryRange(label: '月薪' | '時薪', range: SalaryRange): string {
  const amount =
    range.min === range.max
      ? numberFormat.format(range.min)
      : `${numberFormat.format(range.min)}–${numberFormat.format(range.max)}`
  return `${label} ${amount} 元`
}

export const EMPLOYMENT_TYPE_BADGE_STYLES: Record<EmploymentType, string> = {
  fullTime: 'bg-blue-100 text-blue-800',
  partTime: 'bg-amber-100 text-amber-800',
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
