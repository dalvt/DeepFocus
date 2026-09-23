import { createContext } from 'react'
import type { TimerMode, PomodoroPhase, TimerSettings } from '../types'
import type { SubjectWithStats } from '@/features/subjects/types'
import type { NotificationPermissionStatus } from '../utils/notifications'

export const SETTINGS_STORAGE_KEY = 'deepfocus_timer_settings'

export interface TimerContextType {
  // Settings
  settings: TimerSettings
  updateSettings: (newSettings: TimerSettings) => void

  // Mode & Phase
  timerMode: TimerMode
  setTimerMode: (mode: TimerMode) => void
  pomodoroPhase: PomodoroPhase
  setPomodoroPhase: (phase: PomodoroPhase) => void

  // Running Status & Controls
  isRunning: boolean
  toggleStartPause: () => void
  handleReset: () => void
  handleSkipPhase: () => void
  handleFinishStopwatch: () => Promise<void>
  handleSelectMode: (mode: TimerMode) => void
  handleSelectPhase: (phase: PomodoroPhase) => void

  // Time & Progress
  timeLeft: number
  stopwatchSeconds: number
  completedPomodoros: number
  currentPhaseTotalSeconds: number
  formattedTime: string
  progressPercent: number

  // Linking state
  selectedSubjectId: string
  setSelectedSubjectId: (id: string) => void
  selectedTaskId: string | null
  setSelectedTaskId: (id: string | null) => void
  selectedStudyBlockId: string | null
  setSelectedStudyBlockId: (id: string | null) => void

  // Resolved Subject
  activeSubject?: SubjectWithStats
  effectiveSubjectId: string

  // Browser notifications
  notifPermission: NotificationPermissionStatus
  requestNotificationPermission: () => Promise<NotificationPermissionStatus>
}

export const TimerContext = createContext<TimerContextType | undefined>(undefined)
