import React, { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Timer } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/common/Button'
import { useTasksQuery } from '@/features/tasks'
import { useSubjectsQuery } from '@/features/subjects'
import { useGoalsQuery } from '@/features/goals'
import { ReviewsDueWidget } from '@/features/reviews'
import { useMetricsData, toDateKey, getWeekStart } from '@/features/metrics/api/useMetricsData'
import {
  MetricsTicker,
  DayStreamTimeline,
  DashboardInbox,
  UpcomingDeadlinesCard,
} from '@/features/dashboard'

export const DashboardPage: React.FC = () => {
  const today = useMemo(() => new Date(), [])

  // Data Queries
  const { data: tasks = [] } = useTasksQuery()
  const { data: subjects = [] } = useSubjectsQuery()
  const { data: metrics } = useMetricsData('week')

  const weekStartKey = toDateKey(getWeekStart(today))
  const { data: goals = [] } = useGoalsQuery(weekStartKey)

  // Streak calculation
  const streak = metrics?.streak || {
    currentStreak: 0,
    longestStreak: 0,
    totalDaysStudied: 0,
    lastStudiedDate: null,
    isActiveToday: false,
  }

  // Weekly Goal Progress
  const overallGoal = goals.find((g) => g.subject_id === null)
  const goalTargetMinutes = overallGoal?.target_minutes_per_week || 600
  const actualMinutesThisWeek = overallGoal?.actual_minutes || metrics?.totalMinutes || 0

  // Total credits and pending tasks count
  const totalCredits = useMemo(
    () => subjects.reduce((sum, s) => sum + (s.credits || 0), 0),
    [subjects],
  )
  const pendingTasksCount = useMemo(
    () => tasks.filter((t) => t.status !== 'done').length,
    [tasks],
  )

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <PageHeader
        title="Dashboard"
        description="Today's agenda, focus progress, and deadlines."
        action={
          <div className="flex items-center gap-2">
            <Link to="/tasks">
              <Button variant="secondary" size="sm" icon={<Plus className="h-4 w-4" />}>
                Add Task
              </Button>
            </Link>
            <Link to="/timer">
              <Button variant="primary" size="sm" icon={<Timer className="h-4 w-4" />}>
                Start Focus Session
              </Button>
            </Link>
          </div>
        }
      />

      {/* 1. Horizontal KPI Ticker Strip */}
      <MetricsTicker
        streak={streak}
        actualMinutes={actualMinutesThisWeek}
        targetMinutes={goalTargetMinutes}
        courseCount={subjects.length}
        totalCredits={totalCredits}
        pendingTasksCount={pendingTasksCount}
      />

      {/* 2. Spaced Repetition Due Alert (auto-hides when 0 due) */}
      <ReviewsDueWidget />

      {/* 3. Main Stage: Asymmetric 60/40 Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (60%): Chronological Day Stream */}
        <div className="lg:col-span-7">
          <DayStreamTimeline />
        </div>

        {/* Right Column (40%): Dual Deck (Quick Capture Inbox + Upcoming Deadlines) */}
        <div className="lg:col-span-5 space-y-6">
          <DashboardInbox />
          <UpcomingDeadlinesCard />
        </div>
      </div>
    </div>
  )
}
