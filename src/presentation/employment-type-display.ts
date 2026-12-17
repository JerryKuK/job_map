// 僱用類型在畫面上的呈現：分頁、標籤、薪資名稱與地圖標記的文字與顏色集中在這一張對照表。
// 「正職以月薪、打工以時薪計酬」等規則在 domain（job.ts），這裡只決定怎麼顯示。
import type { EmploymentCombination, EmploymentType, SalaryKind } from '../domain/job'
import type { EmploymentFilter } from '../domain/job-search'

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  fullTime: '正職',
  partTime: '打工',
}

/** 僱用類型標籤的底色與文字色（Tailwind class），與地圖標記同色系 */
export const EMPLOYMENT_TYPE_BADGE_STYLES: Record<EmploymentType, string> = {
  fullTime: 'bg-blue-100 text-blue-800',
  partTime: 'bg-amber-100 text-amber-800',
}

/** 「全部／正職／打工」分頁的標籤 */
export const EMPLOYMENT_FILTER_LABELS: Record<EmploymentFilter, string> = {
  all: '全部',
  ...EMPLOYMENT_TYPE_LABELS,
}

export const SALARY_KIND_LABELS: Record<SalaryKind, '月薪' | '時薪'> = {
  monthly: '月薪',
  hourly: '時薪',
}

/** 地圖標記與圖例的順序 */
export const EMPLOYMENT_COMBINATIONS: readonly EmploymentCombination[] = [
  'fullTime',
  'partTime',
  'both',
]

export const EMPLOYMENT_COMBINATION_LABELS: Record<EmploymentCombination, string> = {
  ...EMPLOYMENT_TYPE_LABELS,
  both: '兩者皆是',
}

/** 地圖標記的三色（CSS 色碼）：正職藍、打工橘、兩者皆是紫，與僱用類型標籤色系一致 */
export const EMPLOYMENT_COMBINATION_COLORS: Record<EmploymentCombination, string> = {
  fullTime: '#2563eb',
  partTime: '#d97706',
  both: '#9333ea',
}
