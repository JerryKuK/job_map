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

/** 例：1.3 公里（四捨五入到小數一位） */
export function formatDistance(km: number): string {
  return `${km.toFixed(1)} 公里`
}
