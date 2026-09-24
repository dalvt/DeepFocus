import React, { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Calendar } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/common/Button'
import { useGoalsQuery } from '@/features/goals'
import { ReviewsDueWidget } from '@/features/reviews'
import { useMetricsData, toDateKey, getWeekStart } from '@/features/metrics/api/useMetricsData'
import {
  FocusHeroBar,
  TodayAgendaCard,
  DashboardInbox,
  UpcomingDeadlinesCard,
} from '@/features/dashboard'

export const DashboardPage: React.FC = () => {
  const today = useMemo(() => new Date(), [])

  // Data Queries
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

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <PageHeader
        title="Dashboard"
        description="Today's agenda, focus station, and deadlines."
        action={
          <div className="flex items-center gap-2">
            <Link to="/tasks">
              <Button variant="secondary" size="sm" icon={<Plus className="h-4 w-4" />}>
                Add Task
              </Button>
            </Link>
            <Link to="/calendar">
              <Button variant="outline" size="sm" icon={<Calendar className="h-4 w-4" />}>
                Calendar
              </Button>
            </Link>
          </div>
        }
      />

      {/* 1. Central Focus Station Command Launcher */}
      <FocusHeroBar
        streak={streak}
        actualMinutes={actualMinutesThisWeek}
        targetMinutes={goalTargetMinutes}
      />

      {/* 2. Spaced Repetition Due Alert (auto-hides when 0 due) */}
      <ReviewsDueWidget />

      {/* 3. The 3-Column Bento Grid: Today's Agenda, Quick-Capture Inbox, and 7-Day Deadlines */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
        {/* Column 1: Today's Agenda */}
        <div className="w-full">
          <TodayAgendaCard />
        </div>

        {/* Column 2: Quick-Capture Inbox */}
        <div className="w-full">
          <DashboardInbox />
        </div>

        {/* Column 3: 7-Day Deadlines Horizon */}
        <div className="w-full md:col-span-2 lg:col-span-1">
          <UpcomingDeadlinesCard />
        </div>
      </div>
    </div>
  )
}
