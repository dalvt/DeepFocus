import type {
  StudyBlock as BaseStudyBlock,
  RecurringEvent as BaseRecurringEvent,
  StudyBlockType,
} from '@/types/database.types'
import type { TaskWithSubject } from '@/features/tasks'
import type { ReviewItemWithSubject } from '@/features/reviews'

export type CalendarViewMode = 'month' | 'week' | 'day'

export interface CalendarFilterState {
  showTasks: boolean
  showExamsDeadlines: boolean
  showStudyBlocks: boolean
  showRecurringClasses: boolean
  showReviews: boolean
  selectedSubjectId: string | 'all'
}

export interface StudyBlockWithSubject extends BaseStudyBlock {
  subject?: { id: string; name: string; color: string } | null
  task?: { id: string; title: string } | null
}

export interface RecurringEventWithSubject extends BaseRecurringEvent {
  subject?: { id: string; name: string; color: string } | null
}

export type UnifiedItemType = 'task' | 'exam_deadline' | 'study_block' | 'recurring_class' | 'review'

export interface UnifiedCalendarItem {
  id: string
  title: string
  itemType: UnifiedItemType
  startTime: Date
  endTime: Date
  subjectName: string
  subjectColor: string
  isDone?: boolean
  priority?: 'low' | 'med' | 'high'
  studyBlockType?: StudyBlockType
  planned?: boolean
  rawTask?: TaskWithSubject
  rawStudyBlock?: StudyBlockWithSubject
  rawRecurringEvent?: RecurringEventWithSubject
  rawReviewItem?: ReviewItemWithSubject
}

export interface StudyBlockFormData {
  subject_id: string
  task_id?: string | null
  start_time: string
  end_time: string
  planned: boolean
  type: StudyBlockType
}

export interface RecurringEventFormData {
  subject_id: string
  title: string
  day_of_week: number
  start_time: string
  end_time: string
}
