import type { Subject as BaseSubject } from '@/types/database.types'

export type Subject = BaseSubject

export interface SubjectWithStats extends Subject {
  tasks?: { id: string; status: string }[]
  activeTasksCount?: number
}

export interface SubjectFormData {
  name: string
  color: string
  professor: string
  credits: number
}

export const SUBJECT_COLOR_PRESETS = [
  { label: 'Indigo', value: '#6366f1' },
  { label: 'Cyan', value: '#06b6d4' },
  { label: 'Emerald', value: '#10b981' },
  { label: 'Amber', value: '#f59e0b' },
  { label: 'Rose', value: '#f43f5e' },
  { label: 'Purple', value: '#a855f7' },
  { label: 'Pink', value: '#ec4899' },
  { label: 'Sky', value: '#0284c7' },
]
