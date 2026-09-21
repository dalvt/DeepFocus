import React, { useState } from 'react'
import { RotateCw, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/common/Button'
import { useMetricsData } from '../api/useMetricsData'
import { useSubjectsQuery } from '@/features/subjects/api/useSubjects'
import { WeeklyBarChart } from '../components/WeeklyBarChart'
import { SubjectDistributionChart } from '../components/SubjectDistributionChart'
import { TaskCompletionChart } from '../components/TaskCompletionChart'
import { StudyConsistencyHeatmap } from '../components/StudyConsistencyHeatmap'
import { GoalProgressCard } from '../components/GoalProgressCard'
import { StreakHeroCard } from '../components/StreakHeroCard'
import { ReviewMetricsCard } from '@/features/reviews'
import type { TimeframeOption } from '../types'

export const MetricsPage: React.FC = () => {
  const [timeframe, setTimeframe] = useState<TimeframeOption>('week')
  const [weeklyBarMode, setWeeklyBarMode] = useState<'this_week' | 'last_7_days'>('this_week')

  const { data: metrics, isLoading, refetch, isRefetching } = useMetricsData(timeframe)
  const { data: subjects = [] } = useSubjectsQuery()

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      <PageHeader
        title="Study Metrics & Analytics"
        description="Quantify your study habits, identify peak focus hours, and monitor goal consistency."
        action={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={<RotateCw className={`h-3.5 w-3.5 ${isRefetching ? 'animate-spin' : ''}`} />}
              onClick={() => refetch()}
              disabled={isRefetching}
            >
              Refresh
            </Button>
            <Link to="/timer">
              <Button variant="primary" size="sm" icon={<Sparkles className="h-4 w-4" />}>
                Start Focus Session
              </Button>
            </Link>
          </div>
        }
      />

      {/* Loading State Skeleton */}
      {isLoading ? (
        <div className="space-y-6 animate-pulse">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-32 rounded-2xl bg-slate-900/60 border border-slate-800" />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-80 rounded-2xl bg-slate-900/60 border border-slate-800" />
            <div className="h-80 rounded-2xl bg-slate-900/60 border border-slate-800" />
          </div>
          <div className="h-48 rounded-2xl bg-slate-900/60 border border-slate-800" />
        </div>
      ) : !metrics ? null : (
        <>
          {/* 1. Streak & Overview Metric Cards */}
          <StreakHeroCard
            streak={metrics.streak}
            totalHours={metrics.totalHours}
            totalSessions={metrics.completedSessions}
            weeklyAverageHours={metrics.weeklyAverageHours}
          />

          {/* 2. Charts Row: Weekly Daily Minutes + Subject Donut Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Weekly bar chart: minutes studied per day */}
            <WeeklyBarChart
              data={metrics.dailyLogs}
              currentMode={weeklyBarMode}
              onModeChange={setWeeklyBarMode}
            />

            {/* Pie/donut chart: time distribution per subject */}
            <SubjectDistributionChart
              data={metrics.distribution}
              timeframe={timeframe}
              onTimeframeChange={setTimeframe}
            />
          </div>

          {/* 3. Mid Row: Task Completion + Weekly Goals Progress */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Task completion rate (done vs pending) per subject */}
            <TaskCompletionChart data={metrics.taskCompletion} />

            {/* Progress bars comparing actual vs goal minutes (from goals table) */}
            <GoalProgressCard items={metrics.goalsProgress} subjects={subjects} />
          </div>

          {/* 4. Spaced Repetition Recall & Retention Analytics */}
          <ReviewMetricsCard />

          {/* 5. Full Width: GitHub-Style Study Consistency Heatmap (~4 Months) */}
          <StudyConsistencyHeatmap days={metrics.heatmapDays} />
        </>
      )}
    </div>
  )
}
