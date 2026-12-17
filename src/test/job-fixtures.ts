// 測試用的職缺資料
import { DEFAULT_LOCATION, type Coordinates } from '../domain/coordinates'
import type { EmploymentType, Job } from '../domain/job'

/** 地球半徑 6371 公里下，緯度 1 度的長度（公里） */
const KM_PER_LAT_DEGREE = (6371 * Math.PI) / 180

/** 某座標正北方 km 公里的座標 */
export function northOf(origin: Coordinates, km: number): Coordinates {
  return { lat: origin.lat + km / KM_PER_LAT_DEGREE, lng: origin.lng }
}

/** 預設位置（台北車站）正北方 km 公里的座標 */
export function northOfDefaultLocation(km: number): Coordinates {
  return northOf(DEFAULT_LOCATION, km)
}

/** 台北 101：測試中代表「我的位置」，與台北車站相距約 5.2 公里 */
export const TAIPEI_101: Coordinates = { lat: 25.033, lng: 121.5654 }

interface JobOverrides {
  readonly id: string
  readonly location: Coordinates
  readonly employmentTypes?: readonly EmploymentType[]
  readonly title?: string
  readonly companyName?: string
  readonly address?: string
  readonly description?: string
  readonly postedAt?: string
}

export function makeJob({
  id,
  location,
  employmentTypes = ['fullTime'],
  title,
  companyName,
  ...details
}: JobOverrides): Job {
  return {
    id,
    title: title ?? `職稱 ${id}`,
    companyName: companyName ?? `公司 ${id}`,
    employmentTypes,
    salary: {
      monthly: employmentTypes.includes('fullTime') ? { min: 32000, max: 45000 } : undefined,
      hourly: employmentTypes.includes('partTime') ? { min: 190, max: 220 } : undefined,
    },
    address: '台北市中正區北平西路 3 號',
    location,
    description: '測試用職缺',
    postedAt: '2026-12-01T01:00:00.000Z',
    ...details,
  }
}
