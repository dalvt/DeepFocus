import type { Task as BaseTask, TaskPriority, TaskStatus, TaskType } from '@/types/database.types'

export type { TaskPriority, TaskStatus, TaskType }

export interface TaskWithSubject extends BaseTask {
  subject?: {
    id: string
    name: string
    color: string
  } | null
}

export interface TaskFormData {
  title: string
  description?: string | null
  due_date?: string | null
  priority: TaskPriority
  status: TaskStatus
  type: TaskType
  subject_id?: string | null
}

export interface TaskFilters {
  subjectId?: string
  type?: TaskType | 'all'
  search?: string
}
