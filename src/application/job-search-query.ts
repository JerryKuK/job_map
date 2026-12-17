// 查詢職缺的條件
import type { JobSearchCriteria } from '../domain/job-search'

/** 查詢職缺時送給 API 的條件：搜尋中心、搜尋範圍與僱用類型篩選 */
export type JobSearchQuery = JobSearchCriteria
