export type TimeframeOption = 'week' | 'month' | 'all'

export interface DailyMinutesData {
  dateKey: string // YYYY-MM-DD
  dayLabel: string // 'Mon', 'Tue'
  shortDate: string // 'Sep 14'
  minutes: number
  hours: number
  sessionCount: number
  isToday: boolean
}

export interface SubjectDistributionData {
  subjectId: string
  name: string
  color: string
  minutes: number
  hours: number
  percentage: number
}

export interface TaskCompletionData {
  subjectId: string
  subjectName: string
  color: string
  done: number
  pending: number
  total: number
  rate: number
}

export interface HeatmapDayData {
  dateKey: string
  date: Date
  dayOfWeek: number // 0 (Sun) to 6 (Sat)
  minutes: number
  sessionCount: number
  level: 0 | 1 | 2 | 3 | 4
  formattedDate: string
}

export interface GoalProgressItem {
  id?: string
  subjectId: string | null // null for overall goal
  title: string
  color: string
  actualMinutes: number
  goalMinutes: number
  percentage: number
  remainingMinutes: number
  isMet: boolean
  isCustomGoal: boolean
}

export interface StreakStats {
  currentStreak: number
  longestStreak: number
  totalDaysStudied: number
  lastStudiedDate: string | null
  isActiveToday: boolean
}

export interface MetricsSummary {
  totalMinutes: number
  totalHours: number
  weeklyAverageHours: number
  completedSessions: number
  streak: StreakStats
  dailyLogs: DailyMinutesData[]
  distribution: SubjectDistributionData[]
  taskCompletion: TaskCompletionData[]
  heatmapDays: HeatmapDayData[]
  goalsProgress: GoalProgressItem[]
}
