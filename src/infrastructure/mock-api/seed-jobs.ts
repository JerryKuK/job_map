// 模擬 API 的初始職缺：以固定亂數種子產生，每次內容相同
import { DEFAULT_LOCATION, type Coordinates } from '../../domain/coordinates'
import type { EmploymentType, Job, SalaryRange } from '../../domain/job'

const SEED = 20261217
/** 散布半徑略小於 15 公里，避免浮點誤差讓邊緣的職缺超出 */
const SCATTER_RADIUS_KM = 14.9
const EARTH_RADIUS_KM = 6371
/** 刊登時間以此為基準往前回推 */
const BASE_POSTED_AT = Date.parse('2026-12-01T09:00:00+08:00')

/** mulberry32：簡單且可重現的 32 位元偽亂數產生器，回傳 [0, 1) */
function createRandom(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type Random = ReturnType<typeof createRandom>

const pick = <T>(random: Random, items: readonly T[]): T =>
  items[Math.floor(random() * items.length)]
const intBetween = (random: Random, min: number, max: number) =>
  min + Math.floor(random() * (max - min + 1))

/** 在圓盤內均勻取點：依方位角與距離推算目的地座標 */
function randomPointWithin(random: Random, center: Coordinates, radiusKm: number): Coordinates {
  const angular = (radiusKm * Math.sqrt(random())) / EARTH_RADIUS_KM
  const bearing = random() * 2 * Math.PI
  const lat1 = (center.lat * Math.PI) / 180
  const lng1 = (center.lng * Math.PI) / 180
  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(angular) + Math.cos(lat1) * Math.sin(angular) * Math.cos(bearing),
  )
  const lng2 =
    lng1 +
    Math.atan2(
      Math.sin(bearing) * Math.sin(angular) * Math.cos(lat1),
      Math.cos(angular) - Math.sin(lat1) * Math.sin(lat2),
    )
  const round6 = (n: number) => Math.round(n * 1e6) / 1e6
  return { lat: round6((lat2 * 180) / Math.PI), lng: round6((lng2 * 180) / Math.PI) }
}

const FULL_TIME_TITLES = [
  '前端工程師',
  '後端工程師',
  '行政助理',
  '會計專員',
  '業務專員',
  '平面設計師',
  '客服專員',
  '行銷企劃',
  '倉儲管理員',
  '護理師',
]
const PART_TIME_TITLES = [
  '門市人員',
  '咖啡師',
  '外場服務生',
  '內場助手',
  '補習班助教',
  '活動工作人員',
  '超商店員',
  '外送員',
  '收銀員',
  '家教',
]
const BOTH_TITLES = ['餐廳儲備幹部', '門市店長', '健身教練', '攝影助理', '物流司機']
const COMPANY_PREFIXES = [
  '台北',
  '大安',
  '信義',
  '中山',
  '松山',
  '北投',
  '板橋',
  '新店',
  '內湖',
  '士林',
]
const COMPANY_SUFFIXES = [
  '科技股份有限公司',
  '餐飲有限公司',
  '貿易股份有限公司',
  '設計工作室',
  '文化事業有限公司',
  '物流股份有限公司',
]
const STREETS = [
  '忠孝東路',
  '中山北路',
  '信義路',
  '仁愛路',
  '民生東路',
  '和平東路',
  '復興南路',
  '敦化北路',
  '南京東路',
  '羅斯福路',
]

function salaryRange(
  random: Random,
  minFloor: number,
  minCeil: number,
  step: number,
  spreadMax: number,
): SalaryRange {
  const min = intBetween(random, minFloor / step, minCeil / step) * step
  const max = min + intBetween(random, 0, spreadMax / step) * step
  return { min, max }
}

function createJob(random: Random, index: number, types: readonly EmploymentType[]): Job {
  const isFullTime = types.includes('fullTime')
  const isPartTime = types.includes('partTime')
  const titles =
    isFullTime && isPartTime ? BOTH_TITLES : isFullTime ? FULL_TIME_TITLES : PART_TIME_TITLES
  const title = pick(random, titles)
  const companyName = `${pick(random, COMPANY_PREFIXES)}${pick(random, COMPANY_SUFFIXES)}`
  const location = randomPointWithin(random, DEFAULT_LOCATION, SCATTER_RADIUS_KM)
  const address = `台北市${pick(random, STREETS)}${intBetween(random, 1, 300)}號`
  const hoursAgo = intBetween(random, 1, 24 * 30)

  return {
    id: `job-${String(index + 1).padStart(3, '0')}`,
    title,
    companyName,
    employmentTypes: types,
    salary: {
      monthly: isFullTime ? salaryRange(random, 30000, 60000, 1000, 20000) : undefined,
      hourly: isPartTime ? salaryRange(random, 190, 300, 5, 60) : undefined,
    },
    address,
    location,
    description: `${companyName}誠徵${title}，歡迎有興趣的朋友加入我們。`,
    postedAt: new Date(BASE_POSTED_AT - hoursAgo * 3600_000).toISOString(),
  }
}

/** 產生 100 筆初始職缺：純正職 45、純打工 45、兩者皆是 10 */
export function createSeedJobs(): Job[] {
  const random = createRandom(SEED)
  const typeSets: (readonly EmploymentType[])[] = [
    ...Array.from({ length: 45 }, () => ['fullTime'] as const),
    ...Array.from({ length: 45 }, () => ['partTime'] as const),
    ...Array.from({ length: 10 }, () => ['fullTime', 'partTime'] as const),
  ]
  // Fisher–Yates 洗牌，讓三種僱用類型交錯分布
  for (let i = typeSets.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[typeSets[i], typeSets[j]] = [typeSets[j], typeSets[i]]
  }
  return typeSets.map((types, index) => createJob(random, index, types))
}
