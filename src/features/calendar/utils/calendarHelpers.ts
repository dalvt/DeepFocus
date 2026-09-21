import type { TaskWithSubject } from '@/features/tasks'
import type { ReviewItemWithSubject } from '@/features/reviews'
import type {
  StudyBlockWithSubject,
  RecurringEventWithSubject,
  UnifiedCalendarItem,
  CalendarFilterState,
} from '../types'

export const isSameDay = (d1: Date, d2: Date): boolean => {
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  )
}

export const isToday = (date: Date): boolean => {
  return isSameDay(date, new Date())
}

export const formatTime = (date: Date): string => {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export const getMonthDays = (currentDate: Date): Date[] => {
  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()

  const firstDayOfMonth = new Date(year, month, 1)
  const lastDayOfMonth = new Date(year, month + 1, 0)

  const days: Date[] = []

  // Preceding days from previous month to start on Sunday
  const startDayOfWeek = firstDayOfMonth.getDay() // 0 = Sun, 1 = Mon ...
  for (let i = startDayOfWeek; i > 0; i--) {
    days.push(new Date(year, month, 1 - i))
  }

  // Days of current month
  for (let i = 1; i <= lastDayOfMonth.getDate(); i++) {
    days.push(new Date(year, month, i))
  }

  // Trailing days from next month to complete 6-row or 5-row grid (multiples of 7)
  const remaining = 7 - (days.length % 7)
  if (remaining < 7) {
    for (let i = 1; i <= remaining; i++) {
      days.push(new Date(year, month + 1, i))
    }
  }

  return days
}

export const getWeekDates = (currentDate: Date): Date[] => {
  const current = new Date(currentDate)
  const day = current.getDay()
  const diff = current.getDate() - day // adjust when day is Sunday
  const sunday = new Date(current.setDate(diff))

  const week: Date[] = []
  for (let i = 0; i < 7; i++) {
    const nextDay = new Date(sunday)
    nextDay.setDate(sunday.getDate() + i)
    week.push(nextDay)
  }
  return week
}

export const unifyCalendarItems = (
  tasks: TaskWithSubject[],
  studyBlocks: StudyBlockWithSubject[],
  recurringEvents: RecurringEventWithSubject[],
  visibleDates: Date[],
  filters: CalendarFilterState,
  reviewItems: ReviewItemWithSubject[] = [],
): UnifiedCalendarItem[] => {
  const items: UnifiedCalendarItem[] = []

  // 1. Process Tasks
  if (filters.showTasks || filters.showExamsDeadlines) {
    tasks.forEach((task) => {
      if (!task.due_date) return

      const isExamOrDeadline = task.type === 'exam' || task.type === 'deadline'
      if (isExamOrDeadline && !filters.showExamsDeadlines) return
      if (!isExamOrDeadline && !filters.showTasks) return

      if (filters.selectedSubjectId !== 'all' && task.subject_id !== filters.selectedSubjectId) {
        return
      }

      const due = new Date(task.due_date)
      const end = new Date(due.getTime() + 45 * 60 * 1000) // 45-minute default span

      items.push({
        id: `task-${task.id}`,
        title: task.title,
        itemType: isExamOrDeadline ? 'exam_deadline' : 'task',
        startTime: due,
        endTime: end,
        subjectName: task.subject?.name || 'General',
        subjectColor: task.subject?.color || '#6366f1',
        isDone: task.status === 'done',
        priority: task.priority,
        rawTask: task,
      })
    })
  }

  // 2. Process Study Blocks
  if (filters.showStudyBlocks) {
    studyBlocks.forEach((block) => {
      if (filters.selectedSubjectId !== 'all' && block.subject_id !== filters.selectedSubjectId) {
        return
      }

      items.push({
        id: `block-${block.id}`,
        title: block.task?.title
          ? `Study: ${block.task.title}`
          : `${block.subject?.name || 'Study Block'} (${block.type})`,
        itemType: 'study_block',
        startTime: new Date(block.start_time),
        endTime: new Date(block.end_time),
        subjectName: block.subject?.name || 'General',
        subjectColor: block.subject?.color || '#6366f1',
        studyBlockType: block.type,
        planned: block.planned,
        rawStudyBlock: block,
      })
    })
  }

  // 3. Process Recurring Classes / Events (Projected onto visible dates)
  if (filters.showRecurringClasses && visibleDates.length > 0) {
    visibleDates.forEach((date) => {
      const dayOfWeek = date.getDay()

      recurringEvents.forEach((rec) => {
        if (rec.day_of_week !== dayOfWeek) return
        if (filters.selectedSubjectId !== 'all' && rec.subject_id !== filters.selectedSubjectId) {
          return
        }

        // Parse HH:MM:SS
        const [startH, startM] = rec.start_time.split(':').map(Number)
        const [endH, endM] = rec.end_time.split(':').map(Number)

        const start = new Date(date)
        start.setHours(startH || 0, startM || 0, 0, 0)

        const end = new Date(date)
        end.setHours(endH || 0, endM || 0, 0, 0)

        items.push({
          id: `rec-${rec.id}-${date.toISOString().slice(0, 10)}`,
          title: `Class: ${rec.title}`,
          itemType: 'recurring_class',
          startTime: start,
          endTime: end,
          subjectName: rec.subject?.name || 'Lecture',
          subjectColor: rec.subject?.color || '#3b82f6',
          rawRecurringEvent: rec,
        })
      })
    })
  }

  // 4. Process Spaced Repetition Scheduled Reviews
  if (filters.showReviews) {
    reviewItems.forEach((rev) => {
      if (!rev.next_review_date) return
      if (filters.selectedSubjectId !== 'all' && rev.subject_id !== filters.selectedSubjectId) {
        return
      }

      const revDate = new Date(rev.next_review_date)
      const end = new Date(revDate.getTime() + 30 * 60 * 1000)

      items.push({
        id: `review-${rev.id}`,
        title: `Review: ${rev.title}`,
        itemType: 'review',
        startTime: revDate,
        endTime: end,
        subjectName: rev.subject?.name || 'Review',
        subjectColor: rev.subject?.color || '#a855f7',
        rawReviewItem: rev,
      })
    })
  }

  return items.sort((a, b) => a.startTime.getTime() - b.startTime.getTime())
}
