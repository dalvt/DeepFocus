export type TimerMode = 'pomodoro' | 'stopwatch'
export type PomodoroPhase = 'work' | 'short_break' | 'long_break'

export interface TimerSettings {
  workMinutes: number
  shortBreakMinutes: number
  longBreakMinutes: number
  longBreakInterval: number
  soundEnabled: boolean
  notificationsEnabled: boolean
  autoStartBreaks: boolean
  autoStartPomodoros: boolean
}

export interface StudySessionWithDetails {
  id: string
  user_id: string
  study_block_id: string | null
  subject_id: string
  duration_minutes: number
  started_at: string
  created_at: string
  subject?: {
    id: string
    name: string
    color: string
  } | null
  study_block?: {
    id: string
    task_id: string | null
    planned: boolean
    type: string
    task?: {
      id: string
      title: string
    } | null
  } | null
}

export interface CreateStudySessionParams {
  subject_id: string
  duration_minutes: number
  started_at: string
  study_block_id?: string | null
  task_id?: string | null
  mode?: 'pomodoro' | 'manual'
}

export const DEFAULT_TIMER_SETTINGS: TimerSettings = {
  workMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  longBreakInterval: 4,
  soundEnabled: true,
  notificationsEnabled: true,
  autoStartBreaks: false,
  autoStartPomodoros: false,
}
