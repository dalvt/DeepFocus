import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type {
  TimeframeOption,
  DailyMinutesData,
  SubjectDistributionData,
  TaskCompletionData,
  HeatmapDayData,
  GoalProgressItem,
  StreakStats,
  MetricsSummary,
} from '../types'
import type { Subject, Task, Goal, GoalInsert } from '@/types/database.types'

export const METRICS_QUERY_KEY = ['metrics-overview'] as const
export const GOALS_QUERY_KEY = ['goals'] as const

// --- Date Utilities ---

export const toDateKey = (d: Date): string => {
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export const getWeekStart = (d: Date = new Date()): Date => {
  const date = new Date(d)
  const day = date.getDay() // 0 = Sun, 1 = Mon, ..., 6 = Sat
  const diff = date.getDate() - day + (day === 0 ? -6 : 1) // align to Monday
  date.setDate(diff)
  date.setHours(0, 0, 0, 0)
  return date
}

export const getWeekEnd = (weekStart: Date): Date => {
  const date = new Date(weekStart)
  date.setDate(date.getDate() + 6)
  date.setHours(23, 59, 59, 999)
  return date
}

// --- Transformations ---

export interface SessionRecord {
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
}

export interface TaskRecord extends Task {
  subject?: {
    id: string
    name: string
    color: string
  } | null
}

export function computeStreakStats(sessions: SessionRecord[]): StreakStats {
  if (!sessions || sessions.length === 0) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      totalDaysStudied: 0,
      lastStudiedDate: null,
      isActiveToday: false,
    }
  }

  const studyDateSet = new Set<string>()
  sessions.forEach((s) => {
    try {
      const key = toDateKey(new Date(s.started_at))
      studyDateSet.add(key)
    } catch {
      // ignore parse error
    }
  })

  const today = new Date()
  const todayKey = toDateKey(today)

  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  const yesterdayKey = toDateKey(yesterday)

  const isActiveToday = studyDateSet.has(todayKey)

  // Calculate current streak
  let currentStreak = 0
  let checkDate: Date | null = null

  if (isActiveToday) {
    checkDate = new Date(today)
  } else if (studyDateSet.has(yesterdayKey)) {
    checkDate = new Date(yesterday)
  }

  if (checkDate) {
    while (studyDateSet.has(toDateKey(checkDate))) {
      currentStreak++
      checkDate.setDate(checkDate.getDate() - 1)
    }
  }

  // Calculate longest streak
  const sortedDates = Array.from(studyDateSet).sort()
  let longestStreak = 0
  let tempStreak = 0
  let prevTimestamp: number | null = null

  sortedDates.forEach((dateStr) => {
    const [y, m, d] = dateStr.split('-').map(Number)
    const currentTimestamp = new Date(y, m - 1, d).getTime()

    if (prevTimestamp === null) {
      tempStreak = 1
    } else {
      const diffDays = Math.round((currentTimestamp - prevTimestamp) / (1000 * 60 * 60 * 24))
      if (diffDays === 1) {
        tempStreak++
      } else if (diffDays > 1) {
        tempStreak = 1
      }
    }
    prevTimestamp = currentTimestamp
    if (tempStreak > longestStreak) {
      longestStreak = tempStreak
    }
  })

  return {
    currentStreak,
    longestStreak,
    totalDaysStudied: studyDateSet.size,
    lastStudiedDate: sortedDates.length > 0 ? sortedDates[sortedDates.length - 1] : null,
    isActiveToday,
  }
}

export function computeWeeklyBarData(
  sessions: SessionRecord[],
  mode: 'this_week' | 'last_7_days' = 'this_week',
): DailyMinutesData[] {
  const result: DailyMinutesData[] = []
  const today = new Date()
  const todayKey = toDateKey(today)

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const monthNames = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ]

  // Pre-index sessions by dateKey
  const minutesByDate: Record<string, { minutes: number; count: number }> = {}
  sessions.forEach((s) => {
    try {
      const k = toDateKey(new Date(s.started_at))
      if (!minutesByDate[k]) minutesByDate[k] = { minutes: 0, count: 0 }
      minutesByDate[k].minutes += s.duration_minutes || 0
      minutesByDate[k].count += 1
    } catch {
      // ignore
    }
  })

  if (mode === 'this_week') {
    const monday = getWeekStart(today)
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday)
      d.setDate(monday.getDate() + i)
      const dateKey = toDateKey(d)
      const dayLabel = dayNames[d.getDay()]
      const shortDate = `${monthNames[d.getMonth()]} ${d.getDate()}`
      const entry = minutesByDate[dateKey] || { minutes: 0, count: 0 }

      result.push({
        dateKey,
        dayLabel,
        shortDate,
        minutes: entry.minutes,
        hours: Math.round((entry.minutes / 60) * 10) / 10,
        sessionCount: entry.count,
        isToday: dateKey === todayKey,
      })
    }
  } else {
    // Last 7 days ending today
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today)
      d.setDate(today.getDate() - i)
      const dateKey = toDateKey(d)
      const dayLabel = dayNames[d.getDay()]
      const shortDate = `${monthNames[d.getMonth()]} ${d.getDate()}`
      const entry = minutesByDate[dateKey] || { minutes: 0, count: 0 }

      result.push({
        dateKey,
        dayLabel,
        shortDate,
        minutes: entry.minutes,
        hours: Math.round((entry.minutes / 60) * 10) / 10,
        sessionCount: entry.count,
        isToday: dateKey === todayKey,
      })
    }
  }

  return result
}

export function computeSubjectDistribution(
  sessions: SessionRecord[],
  timeframe: TimeframeOption,
  subjects: Subject[] = [],
): SubjectDistributionData[] {
  const now = new Date()
  let cutoffDate: Date | null = null

  if (timeframe === 'week') {
    cutoffDate = getWeekStart(now)
  } else if (timeframe === 'month') {
    cutoffDate = new Date(now.getFullYear(), now.getMonth(), 1)
  }

  const filtered = cutoffDate
    ? sessions.filter((s) => new Date(s.started_at) >= cutoffDate!)
    : sessions

  const subjectMap = new Map<string, { name: string; color: string }>()
  subjects.forEach((s) => {
    subjectMap.set(s.id, { name: s.name, color: s.color })
  })

  const totalsBySubject: Record<string, number> = {}
  let grandTotal = 0

  filtered.forEach((s) => {
    const subId = s.subject_id || 'unknown'
    const mins = s.duration_minutes || 0
    totalsBySubject[subId] = (totalsBySubject[subId] || 0) + mins
    grandTotal += mins
  })

  if (grandTotal === 0) return []

  return Object.entries(totalsBySubject)
    .map(([subId, minutes]) => {
      const subInfo = subjectMap.get(subId) || {
        name: 'General / Uncategorized',
        color: '#6366f1',
      }
      return {
        subjectId: subId,
        name: subInfo.name,
        color: subInfo.color,
        minutes,
        hours: Math.round((minutes / 60) * 10) / 10,
        percentage: Math.round((minutes / grandTotal) * 100),
      }
    })
    .sort((a, b) => b.minutes - a.minutes)
}

export function computeTaskCompletion(
  tasks: TaskRecord[],
  subjects: Subject[] = [],
): TaskCompletionData[] {
  const subjectMap = new Map<string, { name: string; color: string }>()
  subjects.forEach((s) => {
    subjectMap.set(s.id, { name: s.name, color: s.color })
  })

  // Group tasks by subject
  const stats: Record<string, { done: number; pending: number }> = {}

  tasks.forEach((t) => {
    const subId = t.subject_id || 'uncategorized'
    if (!stats[subId]) stats[subId] = { done: 0, pending: 0 }
    if (t.status === 'done') {
      stats[subId].done++
    } else {
      stats[subId].pending++
    }
  })

  const result: TaskCompletionData[] = []

  // Ensure subjects appear even if 0 tasks
  subjects.forEach((sub) => {
    const st = stats[sub.id] || { done: 0, pending: 0 }
    const total = st.done + st.pending
    result.push({
      subjectId: sub.id,
      subjectName: sub.name,
      color: sub.color,
      done: st.done,
      pending: st.pending,
      total,
      rate: total > 0 ? Math.round((st.done / total) * 100) : 0,
    })
  })

  // Include uncategorized tasks if present
  if (stats['uncategorized']) {
    const st = stats['uncategorized']
    const total = st.done + st.pending
    if (total > 0) {
      result.push({
        subjectId: 'uncategorized',
        subjectName: 'Inbox / Quick Tasks',
        color: '#94a3b8',
        done: st.done,
        pending: st.pending,
        total,
        rate: Math.round((st.done / total) * 100),
      })
    }
  }

  return result
}

export function computeHeatmapData(
  sessions: SessionRecord[],
  totalWeeks = 17, // ~4 months
): HeatmapDayData[] {
  const today = new Date()

  // Find the upcoming or current Saturday to align week columns evenly
  const dayOfWeek = today.getDay() // 0 = Sun, 6 = Sat
  const endGridDate = new Date(today)
  endGridDate.setDate(today.getDate() + (6 - dayOfWeek))
  endGridDate.setHours(23, 59, 59, 999)

  const totalDays = totalWeeks * 7
  const startGridDate = new Date(endGridDate)
  startGridDate.setDate(endGridDate.getDate() - totalDays + 1)
  startGridDate.setHours(0, 0, 0, 0)

  // Pre-index sessions by dateKey
  const minutesByDate: Record<string, { minutes: number; count: number }> = {}
  sessions.forEach((s) => {
    try {
      const k = toDateKey(new Date(s.started_at))
      if (!minutesByDate[k]) minutesByDate[k] = { minutes: 0, count: 0 }
      minutesByDate[k].minutes += s.duration_minutes || 0
      minutesByDate[k].count += 1
    } catch {
      // ignore
    }
  })

  const result: HeatmapDayData[] = []
  const monthNames = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ]
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  for (let i = 0; i < totalDays; i++) {
    const d = new Date(startGridDate)
    d.setDate(startGridDate.getDate() + i)
    const dateKey = toDateKey(d)
    const entry = minutesByDate[dateKey] || { minutes: 0, count: 0 }
    const mins = entry.minutes

    let level: 0 | 1 | 2 | 3 | 4 = 0
    if (mins >= 120) level = 4
    else if (mins >= 60) level = 3
    else if (mins >= 30) level = 2
    else if (mins > 0) level = 1

    const formattedDate = `${dayNames[d.getDay()]}, ${monthNames[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`

    result.push({
      dateKey,
      date: d,
      dayOfWeek: d.getDay(),
      minutes: mins,
      sessionCount: entry.count,
      level,
      formattedDate,
    })
  }

  return result
}

export function computeGoalsProgress(
  goals: Goal[],
  sessions: SessionRecord[],
  subjects: Subject[],
): GoalProgressItem[] {
  const weekStart = getWeekStart()
  const weekStartKey = toDateKey(weekStart)

  // Filter current week sessions
  const currentWeekSessions = sessions.filter((s) => {
    try {
      return new Date(s.started_at) >= weekStart
    } catch {
      return false
    }
  })

  const actualMinutesBySubject: Record<string, number> = {}
  let actualTotalMinutes = 0

  currentWeekSessions.forEach((s) => {
    const mins = s.duration_minutes || 0
    actualTotalMinutes += mins
    const subId = s.subject_id || 'unknown'
    actualMinutesBySubject[subId] = (actualMinutesBySubject[subId] || 0) + mins
  })

  // Check for an overall weekly goal for current week (subject_id === null)
  const overallGoal = goals.find((g) => g.subject_id === null && g.week_start_date === weekStartKey)

  // Default overall target is 600 min (10 hours) if none defined
  const overallGoalMinutes = overallGoal ? overallGoal.target_minutes_per_week : 600
  const overallPercentage = Math.round((actualTotalMinutes / overallGoalMinutes) * 100)

  const items: GoalProgressItem[] = [
    {
      id: overallGoal?.id,
      subjectId: null,
      title: 'Overall Weekly Target',
      color: '#6366f1',
      actualMinutes: actualTotalMinutes,
      goalMinutes: overallGoalMinutes,
      percentage: overallPercentage,
      remainingMinutes: Math.max(0, overallGoalMinutes - actualTotalMinutes),
      isMet: actualTotalMinutes >= overallGoalMinutes,
      isCustomGoal: !!overallGoal,
    },
  ]

  // Per subject goals
  subjects.forEach((sub) => {
    const subGoal = goals.find((g) => g.subject_id === sub.id && g.week_start_date === weekStartKey)
    // Default subject target is credits * 60 min (or 180 min default)
    const defaultTarget = Math.max(60, (sub.credits || 3) * 60)
    const goalMinutes = subGoal ? subGoal.target_minutes_per_week : defaultTarget
    const actualMinutes = actualMinutesBySubject[sub.id] || 0
    const percentage = Math.round((actualMinutes / goalMinutes) * 100)

    items.push({
      id: subGoal?.id,
      subjectId: sub.id,
      title: sub.name,
      color: sub.color,
      actualMinutes,
      goalMinutes,
      percentage,
      remainingMinutes: Math.max(0, goalMinutes - actualMinutes),
      isMet: actualMinutes >= goalMinutes,
      isCustomGoal: !!subGoal,
    })
  })

  return items
}

// --- Main Hook ---

export const useMetricsData = (timeframe: TimeframeOption = 'week') => {
  return useQuery({
    queryKey: [...METRICS_QUERY_KEY, timeframe],
    queryFn: async (): Promise<MetricsSummary> => {
      // Parallel queries
      const [sessionsRes, tasksRes, subjectsRes, goalsRes] = await Promise.all([
        supabase
          .from('study_sessions')
          .select('*, subject:subjects(id, name, color)')
          .order('started_at', { ascending: false }),
        supabase.from('tasks').select('*, subject:subjects(id, name, color)'),
        supabase.from('subjects').select('*').order('name', { ascending: true }),
        supabase.from('goals').select('*'),
      ])

      if (sessionsRes.error) throw sessionsRes.error
      if (tasksRes.error) throw tasksRes.error
      if (subjectsRes.error) throw subjectsRes.error
      if (goalsRes.error) throw goalsRes.error

      const sessions = (sessionsRes.data || []) as SessionRecord[]
      const tasks = (tasksRes.data || []) as TaskRecord[]
      const subjects = (subjectsRes.data || []) as Subject[]
      const goals = (goalsRes.data || []) as Goal[]

      // Summary totals
      const totalMinutes = sessions.reduce((sum, s) => sum + (s.duration_minutes || 0), 0)
      const totalHours = Math.round((totalMinutes / 60) * 10) / 10

      // Weekly average calculation based on active weeks
      const streak = computeStreakStats(sessions)
      const totalWeeksActive = Math.max(1, Math.ceil(streak.totalDaysStudied / 7))
      const weeklyAverageHours = Math.round((totalHours / totalWeeksActive) * 10) / 10

      const dailyLogs = computeWeeklyBarData(sessions, 'this_week')
      const distribution = computeSubjectDistribution(sessions, timeframe, subjects)
      const taskCompletion = computeTaskCompletion(tasks, subjects)
      const heatmapDays = computeHeatmapData(sessions, 17)
      const goalsProgress = computeGoalsProgress(goals, sessions, subjects)

      return {
        totalMinutes,
        totalHours,
        weeklyAverageHours,
        completedSessions: sessions.length,
        streak,
        dailyLogs,
        distribution,
        taskCompletion,
        heatmapDays,
        goalsProgress,
      }
    },
  })
}

/**
 * Mutation to create or update a weekly goal in the goals table
 */
export const useUpsertGoalMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      subject_id,
      target_minutes_per_week,
      week_start_date,
    }: {
      subject_id: string | null
      target_minutes_per_week: number
      week_start_date: string
    }) => {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) throw new Error('Not authenticated')

      // Check if goal row already exists for this week and subject
      let query = supabase.from('goals').select('id').eq('week_start_date', week_start_date)

      if (subject_id === null) {
        query = query.is('subject_id', null)
      } else {
        query = query.eq('subject_id', subject_id)
      }

      const { data: existing, error: findError } = await query.maybeSingle()
      if (findError) throw findError

      if (existing) {
        // Update
        const { data, error } = await supabase
          .from('goals')
          .update({ target_minutes_per_week })
          .eq('id', existing.id)
          .select()
          .single()

        if (error) throw error
        return data
      } else {
        // Insert
        const payload: GoalInsert = {
          user_id: user.id,
          subject_id,
          target_minutes_per_week,
          week_start_date,
        }

        const { data, error } = await supabase.from('goals').insert(payload).select().single()
        if (error) throw error
        return data
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: METRICS_QUERY_KEY })
      queryClient.invalidateQueries({ queryKey: GOALS_QUERY_KEY })
    },
  })
}
