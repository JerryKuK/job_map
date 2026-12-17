// 清單與詳情共用的職缺呈現：僱用類型標籤與薪資
import type { EmploymentType, Salary } from '../../domain/job'
import { EMPLOYMENT_TYPE_BADGE_STYLES, EMPLOYMENT_TYPE_LABELS } from '../employment-type-display'
import { formatSalaryRange } from './format'

/** 僱用類型標籤（正職藍、打工橘），一種一個 */
export function EmploymentTypeBadges({ types }: { types: readonly EmploymentType[] }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {types.map((type) => (
        <span
          key={type}
          className={`rounded px-2 py-0.5 text-xs font-medium ${EMPLOYMENT_TYPE_BADGE_STYLES[type]}`}
        >
          {EMPLOYMENT_TYPE_LABELS[type]}
        </span>
      ))}
    </div>
  )
}

/** 薪資：有月薪、時薪各顯示一行，例如「月薪 32,000–45,000 元」 */
export function SalaryLines({ salary, className }: { salary: Salary; className?: string }) {
  return (
    <div className={className}>
      {salary.monthly && <p>{formatSalaryRange('monthly', salary.monthly)}</p>}
      {salary.hourly && <p>{formatSalaryRange('hourly', salary.hourly)}</p>}
    </div>
  )
}
