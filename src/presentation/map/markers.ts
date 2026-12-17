// 把職缺轉成地圖標記：依僱用類型組合決定顏色，與圖例共用同一張對照表
import type { JobMarker } from '../../application/map-view'
import { employmentCombinationOf, type Job } from '../../domain/job'
import { EMPLOYMENT_COMBINATION_COLORS } from '../employment-type-display'

export function toJobMarker(job: Job): JobMarker {
  const kind = employmentCombinationOf(job.employmentTypes)
  return {
    id: job.id,
    title: job.title,
    location: job.location,
    kind,
    color: EMPLOYMENT_COMBINATION_COLORS[kind],
  }
}
