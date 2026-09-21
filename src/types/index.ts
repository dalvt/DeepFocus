import type { LucideIcon } from 'lucide-react'

export interface NavigationItem {
  name: string
  to: string
  icon: LucideIcon
  badge?: string | number
  description?: string
}

export type Priority = 'low' | 'medium' | 'high' | 'urgent'

export type Status = 'todo' | 'in_progress' | 'completed' | 'archived'

export interface Subject {
  id: string
  title: string
  code?: string
  color: string
  totalHoursStudied: number
  targetHoursPerWeek: number
}

export interface Task {
  id: string
  subjectId: string
  title: string
  description?: string
  dueDate?: string
  priority: Priority
  status: Status
  estimatedMinutes?: number
}

export interface Goal {
  id: string
  title: string
  targetDate: string
  progress: number
  targetHours: number
  completedHours: number
}

export interface StudySession {
  id: string
  subjectId: string
  taskId?: string
  startedAt: string
  durationMinutes: number
  notes?: string
}
