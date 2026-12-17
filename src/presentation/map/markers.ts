// 職缺標記的分類與顏色；地圖標記與圖例共用同一組顏色
import type { JobMarker, MarkerKind } from '../../application/map-view'
import type { Job } from '../../domain/job'

export const MARKER_KINDS: readonly MarkerKind[] = ['fullTime', 'partTime', 'both']

export const MARKER_KIND_LABELS: Record<MarkerKind, string> = {
  fullTime: '正職',
  partTime: '打工',
  both: '兩者皆是',
}

/** 三色：正職藍、打工橘、兩者皆是紫（與清單的僱用類型標籤色系一致） */
export const MARKER_COLORS: Record<MarkerKind, string> = {
  fullTime: '#2563eb',
  partTime: '#d97706',
  both: '#9333ea',
}

export function markerKindOf(job: Job): MarkerKind {
  const fullTime = job.employmentTypes.includes('fullTime')
  const partTime = job.employmentTypes.includes('partTime')
  if (fullTime && partTime) return 'both'
  return fullTime ? 'fullTime' : 'partTime'
}

export function toJobMarker(job: Job): JobMarker {
  const kind = markerKindOf(job)
  return { id: job.id, title: job.title, location: job.location, kind, color: MARKER_COLORS[kind] }
}
