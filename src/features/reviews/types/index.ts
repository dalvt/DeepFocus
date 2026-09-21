import type {
  ReviewItem as BaseReviewItem,
  ReviewLog as BaseReviewLog,
  ReviewItemType,
} from '@/types/database.types'

export type { ReviewItemType }

export interface ReviewItemWithSubject extends BaseReviewItem {
  subject?: { id: string; name: string; color: string } | null
  task?: { id: string; title: string } | null
}

export type ReviewLog = BaseReviewLog

export type SM2Rating = 1 | 2 | 3 | 4 // 1: Again, 2: Hard, 3: Good, 4: Easy

export interface SM2Result {
  interval_days: number
  repetitions: number
  ease_factor: number
  next_review_date: string
}

export interface ReviewItemFormData {
  subject_id: string | null
  task_id: string | null
  type: ReviewItemType
  title: string
  content: string
}

export interface ReviewFilterState {
  search: string
  subjectId: string | 'all'
  type: ReviewItemType | 'all'
  dueOnly: boolean
}

export interface ReviewSessionSummary {
  totalReviewed: number
  againCount: number
  hardCount: number
  goodCount: number
  easyCount: number
}
