import React, { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Timer,
  BookOpen,
  Calendar,
  ArrowRight,
  Flame,
  Clock,
  CheckCircle2,
  Plus,
  AlertTriangle,
  Sparkles,
  CalendarClock,
  Target,
  Brain,
} from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Card } from '@/components/common/Card'
import { Button } from '@/components/common/Button'
import { Badge } from '@/components/common/Badge'
import { useTasksQuery, useUpdateTaskMutation } from '@/features/tasks'
import { useSubjectsQuery } from '@/features/subjects'
import { useStudyBlocksQuery, useRecurringEventsQuery } from '@/features/calendar'
import { useGoalsQuery } from '@/features/goals'
import { useReviewItemsQuery, ReviewsDueWidget, isItemDue } from '@/features/reviews'
import { useMetricsData, toDateKey, getWeekStart } from '@/features/metrics/api/useMetricsData'
import type { TaskWithSubject } from '@/features/tasks/types'
import type { StudyBlockWithSubject, RecurringEventWithSubject } from '@/features/calendar/types'

interface AgendaItem {
  id: string
  title: string
  timeStr: string
  type: 'task' | 'study_block' | 'class' | 'review'
  subjectName: string
  subjectColor: string
  isDone?: boolean
  rawTask?: TaskWithSubject
  rawBlock?: StudyBlockWithSubject
}

export const DashboardPage: React.FC = () => {
  const today = useMemo(() => new Date(), [])
  const todayKey = toDateKey(today)
  const currentDayOfWeek = today.getDay()

  // Data Queries
  const { data: tasks = [], isLoading: tasksLoading } = useTasksQuery()
  const { data: subjects = [] } = useSubjectsQuery()
  const { data: studyBlocks = [] } = useStudyBlocksQuery()
  const { data: recurringEvents = [] } = useRecurringEventsQuery()
  const { data: reviewItems = [] } = useReviewItemsQuery()
  const { data: metrics } = useMetricsData('week')

  const weekStartKey = toDateKey(getWeekStart(today))
  const { data: goals = [] } = useGoalsQuery(weekStartKey)

  const updateTaskMutation = useUpdateTaskMutation()

  // 1. Current Streak calculation
  const streak = metrics?.streak || {
    currentStreak: 0,
    longestStreak: 0,
    totalDaysStudied: 0,
    lastStudiedDate: null,
    isActiveToday: false,
  }

  // 2. Weekly Goal Progress at a glance
  const overallGoal = goals.find((g) => g.subject_id === null)
  const goalTargetMinutes = overallGoal?.target_minutes_per_week || 600
  const actualMinutesThisWeek = overallGoal?.actual_minutes || metrics?.totalMinutes || 0
  const goalPercentage = Math.round((actualMinutesThisWeek / goalTargetMinutes) * 100)
  const isGoalMet = actualMinutesThisWeek >= goalTargetMinutes

  const formatHoursMinutes = (minutes: number) => {
    const h = Math.floor(minutes / 60)
    const m = minutes % 60
    if (h > 0) return `${h}h ${m > 0 ? `${m}m` : ''}`
    return `${m}m`
  }

  // 3. Today's Agenda (Tasks due today + scheduled study blocks + recurring classes + reviews)
  const agendaItems = useMemo((): AgendaItem[] => {
    const items: AgendaItem[] = []

    // Reviews due today or overdue
    reviewItems.forEach((rev) => {
      if (isItemDue(rev.next_review_date)) {
        items.push({
          id: `review-${rev.id}`,
          title: `Review: ${rev.title}`,
          timeStr: 'Due Today',
          type: 'review',
          subjectName: rev.subject?.name || 'General',
          subjectColor: rev.subject?.color || '#a855f7',
        })
      }
    })

    // Study Blocks for today
    studyBlocks.forEach((block) => {
      try {
        const bStart = new Date(block.start_time)
        if (toDateKey(bStart) === todayKey) {
          const sTime = bStart.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
          const eTime = new Date(block.end_time).toLocaleTimeString([], {
            hour: 'numeric',
            minute: '2-digit',
          })
          items.push({
            id: `block-${block.id}`,
            title: block.task?.title
              ? `Focus on ${block.task.title}`
              : `${block.type === 'pomodoro' ? 'Pomodoro' : 'Study'} Block`,
            timeStr: `${sTime} - ${eTime}`,
            type: 'study_block',
            subjectName: block.subject?.name || 'General Study',
            subjectColor: block.subject?.color || '#6366f1',
            rawBlock: block,
          })
        }
      } catch {
        // ignore date parse error
      }
    })

    // Recurring classes for today's day of week
    recurringEvents.forEach((ev: RecurringEventWithSubject) => {
      if (ev.day_of_week === currentDayOfWeek) {
        items.push({
          id: `class-${ev.id}`,
          title: ev.title,
          timeStr: `${ev.start_time.slice(0, 5)} - ${ev.end_time.slice(0, 5)}`,
          type: 'class',
          subjectName: ev.subject?.name || 'Class',
          subjectColor: ev.subject?.color || '#06b6d4',
        })
      }
    })

    // Tasks due today or overdue pending tasks
    tasks.forEach((task) => {
      if (!task.due_date) return
      try {
        const dKey = toDateKey(new Date(task.due_date))
        if (dKey === todayKey || (dKey < todayKey && task.status !== 'done')) {
          const isOverdue = dKey < todayKey
          items.push({
            id: `task-${task.id}`,
            title: task.title,
            timeStr: isOverdue ? 'Overdue' : 'Due Today',
            type: 'task',
            subjectName: task.subject?.name || 'Task',
            subjectColor: task.subject?.color || '#94a3b8',
            isDone: task.status === 'done',
            rawTask: task,
          })
        }
      } catch {
        // ignore
      }
    })

    // Sort: classes and study blocks by time, then tasks
    return items.sort((a, b) => {
      if (a.type === 'task' && b.type !== 'task') return 1
      if (a.type !== 'task' && b.type === 'task') return -1
      return a.timeStr.localeCompare(b.timeStr)
    })
  }, [studyBlocks, recurringEvents, tasks, reviewItems, todayKey, currentDayOfWeek])

  // 4. Upcoming Deadlines within 7 Days as Countdown Cards
  const upcomingDeadlines = useMemo(() => {
    const next7Days = new Date(today)
    next7Days.setDate(today.getDate() + 7)
    next7Days.setHours(23, 59, 59, 999)

    return tasks
      .filter((t) => {
        if (t.status === 'done') return false
        if (!t.due_date) return false
        try {
          const d = new Date(t.due_date)
          return d <= next7Days // within next 7 days or overdue
        } catch {
          return false
        }
      })
      .map((t) => {
        const dueDate = new Date(t.due_date!)
        const diffDays = Math.round(
          (new Date(dueDate.toDateString()).getTime() - new Date(today.toDateString()).getTime()) /
            (1000 * 60 * 60 * 24),
        )

        const { countdownLabel, urgencyVariant } = (() => {
          if (diffDays < 0) {
            return {
              countdownLabel: `Overdue by ${Math.abs(diffDays)}d`,
              urgencyVariant: 'rose' as const,
            }
          }
          if (diffDays === 0) {
            return { countdownLabel: 'Due Today', urgencyVariant: 'amber' as const }
          }
          if (diffDays === 1) {
            return { countdownLabel: 'Tomorrow', urgencyVariant: 'amber' as const }
          }
          return { countdownLabel: `In ${diffDays} days`, urgencyVariant: 'indigo' as const }
        })()

        return {
          ...t,
          diffDays,
          countdownLabel,
          urgencyVariant,
        }
      })
      .sort((a, b) => a.diffDays - b.diffDays)
  }, [tasks, today])

  const handleToggleTask = async (task: TaskWithSubject) => {
    const nextStatus = task.status === 'done' ? 'pending' : 'done'
    await updateTaskMutation.mutateAsync({
      id: task.id,
      data: { status: nextStatus },
    })
  }

  const priorityBadges = {
    high: <Badge variant="rose">High</Badge>,
    med: <Badge variant="amber">Med</Badge>,
    low: <Badge variant="slate">Low</Badge>,
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <PageHeader
        title="Welcome back, Scholar 👋"
        description="Here is your study overview, today's schedule, and countdown to upcoming deadlines."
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

      {/* Top Row: Current Streak, Goal Progress at a Glance, & Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* 1. Current Streak Hero Card */}
        <Card className="relative overflow-hidden p-5 border-amber-500/20 bg-gradient-to-br from-amber-950/30 via-slate-900/80 to-slate-950 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <Flame className="h-4 w-4 fill-amber-400" />
              Current Streak
            </span>
            {streak.isActiveToday ? (
              <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                Active Today
              </span>
            ) : (
              <span className="rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] font-bold text-amber-400">
                Pending Today
              </span>
            )}
          </div>

          <div className="my-2.5">
            <div className="flex items-baseline gap-1.5">
              <span className="text-4xl font-black text-white font-mono">
                {streak.currentStreak}
              </span>
              <span className="text-sm font-semibold text-slate-400">
                {streak.currentStreak === 1 ? 'day' : 'days'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              {streak.isActiveToday
                ? 'Streak secured for today! Great dedication.'
                : 'Study for at least 1 session today to keep your streak!'}
            </p>
          </div>

          <div className="flex items-center justify-between border-t border-slate-800/80 pt-2 text-[11px] text-slate-400">
            <span>Personal Best: {streak.longestStreak} days</span>
            <Link to="/metrics" className="text-amber-400 hover:underline flex items-center gap-1">
              Metrics <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </Card>

        {/* 2. Weekly Goal Progress at a Glance */}
        <Card className="p-5 border-indigo-500/20 bg-gradient-to-br from-indigo-950/30 via-slate-900/80 to-slate-950 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
              <Target className="h-4 w-4 text-indigo-400" />
              Weekly Goal Progress
            </span>
            <span className="font-mono text-xs font-bold text-indigo-300">{goalPercentage}%</span>
          </div>

          <div className="my-2.5 space-y-2">
            <div className="flex items-baseline justify-between text-xs">
              <span className="font-mono text-white text-lg font-bold">
                {formatHoursMinutes(actualMinutesThisWeek)}
              </span>
              <span className="text-slate-400 text-xs font-mono">
                / {formatHoursMinutes(goalTargetMinutes)} target
              </span>
            </div>

            {/* Progress bar */}
            <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  isGoalMet
                    ? 'bg-gradient-to-r from-emerald-500 to-emerald-400'
                    : 'bg-gradient-to-r from-indigo-500 to-cyan-400'
                }`}
                style={{ width: `${Math.min(100, goalPercentage)}%` }}
              />
            </div>

            <p className="text-[11px] text-slate-400">
              {isGoalMet
                ? 'Weekly target reached! Keep up the great work.'
                : `${formatHoursMinutes(Math.max(0, goalTargetMinutes - actualMinutesThisWeek))} remaining this week.`}
            </p>
          </div>

          <div className="flex items-center justify-between border-t border-slate-800/80 pt-2 text-[11px] text-slate-400">
            <span>Resets on Monday</span>
            <Link to="/goals" className="text-indigo-400 hover:underline flex items-center gap-1">
              Adjust Goals <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </Card>

        {/* 3. Focus & Academic Status */}
        <Card className="p-5 border-slate-800 bg-slate-900/60 backdrop-blur-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <BookOpen className="h-4 w-4 text-cyan-400" />
              Academic Load
            </span>
            <span className="text-xs text-slate-400 font-mono">{subjects.length} courses</span>
          </div>

          <div className="my-2.5">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-white font-mono">
                {tasks.filter((t) => t.status !== 'done').length}
              </span>
              <span className="text-xs font-medium text-slate-400">pending tasks</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              {upcomingDeadlines.length} assignments due within 7 days
            </p>
          </div>

          <div className="flex items-center justify-between border-t border-slate-800/80 pt-2 text-[11px] text-slate-400">
            <span>{subjects.reduce((sum, s) => sum + (s.credits || 0), 0)} Total Credits</span>
            <Link to="/calendar" className="text-cyan-400 hover:underline flex items-center gap-1">
              View Calendar <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </Card>
      </div>

      {/* Spaced Repetition Due Notification Widget */}
      <ReviewsDueWidget />

      {/* Main Grid: Today's Agenda (Left) & Upcoming Deadlines (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Today's Agenda (Tasks + Study Blocks + Classes) */}
        <div className="lg:col-span-2 space-y-4">
          <Card className="p-5 border-slate-800 bg-slate-900/60 backdrop-blur-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400">
                  <Calendar className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Today's Agenda</h3>
                  <p className="text-xs text-slate-400">
                    {today.toLocaleDateString([], {
                      weekday: 'long',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Link to="/calendar">
                  <Button variant="outline" size="sm" className="text-xs">
                    Full Calendar
                  </Button>
                </Link>
              </div>
            </div>

            {/* Agenda List */}
            {agendaItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center rounded-xl border border-dashed border-slate-800 bg-slate-950/30 p-6">
                <Sparkles className="h-8 w-8 text-slate-600 mb-2" />
                <h4 className="text-sm font-medium text-slate-300">Your agenda is clear today</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-sm">
                  Schedule a focused study block on the calendar or jump right into the timer!
                </p>
                <div className="mt-4 flex items-center gap-2">
                  <Link to="/calendar">
                    <Button variant="secondary" size="sm" className="text-xs">
                      Schedule Block
                    </Button>
                  </Link>
                  <Link to="/timer">
                    <Button variant="primary" size="sm" className="text-xs">
                      Start Timer
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {agendaItems.map((item) => {
                  const isTask = item.type === 'task'
                  const isBlock = item.type === 'study_block'
                  const isReview = item.type === 'review'

                  return (
                    <div
                      key={item.id}
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 transition ${
                        item.isDone
                          ? 'border-slate-800/40 bg-slate-950/20 opacity-60'
                          : 'border-slate-800/80 bg-slate-950/40 hover:border-slate-700/80'
                      }`}
                    >
                      {/* Left: Indicator & Content */}
                      <div className="flex items-center gap-3 min-w-0">
                        {isTask && item.rawTask ? (
                          <button
                            onClick={() => handleToggleTask(item.rawTask!)}
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition cursor-pointer ${
                              item.isDone
                                ? 'border-emerald-500 bg-emerald-500 text-white'
                                : 'border-slate-700 hover:border-indigo-400 bg-slate-800/80'
                            }`}
                            title={item.isDone ? 'Mark as incomplete' : 'Mark as completed'}
                          >
                            {item.isDone && <CheckCircle2 className="h-3.5 w-3.5" />}
                          </button>
                        ) : isBlock ? (
                          <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-indigo-500/15 text-indigo-400">
                            <Timer className="h-3.5 w-3.5" />
                          </div>
                        ) : isReview ? (
                          <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-purple-500/15 text-purple-400">
                            <Brain className="h-3.5 w-3.5" />
                          </div>
                        ) : (
                          <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-cyan-500/15 text-cyan-400">
                            <CalendarClock className="h-3.5 w-3.5" />
                          </div>
                        )}

                        <div className="min-w-0">
                          <p
                            className={`text-xs font-medium truncate ${
                              item.isDone ? 'line-through text-slate-500' : 'text-slate-200'
                            }`}
                          >
                            {item.title}
                          </p>
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-0.5">
                            <span
                              className="h-1.5 w-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: item.subjectColor }}
                            />
                            <span className="truncate">{item.subjectName}</span>
                          </div>
                        </div>
                      </div>

                      {/* Right: Time Badge & Quick Action */}
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-[11px] text-slate-400 bg-slate-800/80 px-2 py-0.5 rounded">
                          {item.timeStr}
                        </span>

                        {isBlock && (
                          <Link to="/timer">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-xs text-indigo-400 py-0.5 px-2"
                            >
                              Focus
                            </Button>
                          </Link>
                        )}

                        {isReview && (
                          <Link to="/reviews">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-xs text-purple-400 hover:text-purple-300 py-0.5 px-2"
                            >
                              Review
                            </Button>
                          </Link>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </Card>
        </div>

        {/* Right 1 Col: Upcoming Deadlines within 7 days as Countdown Cards */}
        <div className="space-y-4">
          <Card className="p-5 border-slate-800 bg-slate-900/60 backdrop-blur-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-400" />
                <h3 className="text-sm font-semibold text-white">Upcoming Deadlines</h3>
              </div>
              <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-mono text-slate-400">
                Next 7 Days
              </span>
            </div>

            {/* Countdown Cards List */}
            {tasksLoading ? (
              <div className="py-8 text-center text-xs text-slate-500 animate-pulse">
                Loading deadlines...
              </div>
            ) : upcomingDeadlines.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 rounded-xl border border-dashed border-slate-800 bg-slate-950/20 p-4">
                <CheckCircle2 className="h-7 w-7 text-emerald-500/60 mx-auto mb-2" />
                <p className="font-medium text-slate-300">No urgent deadlines</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  No exams or assignments due within the next 7 days.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {upcomingDeadlines.map((task) => {
                  const subjectColor = task.subject?.color || '#6366f1'

                  return (
                    <div
                      key={task.id}
                      className="group rounded-xl border border-slate-800/80 bg-slate-950/50 p-3 hover:border-slate-700/80 transition space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-200 truncate group-hover:text-white transition">
                            {task.title}
                          </p>
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-1">
                            <span
                              className="h-1.5 w-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: subjectColor }}
                            />
                            <span className="truncate">{task.subject?.name || 'General'}</span>
                          </div>
                        </div>

                        {/* Priority Badge */}
                        <div className="shrink-0">{priorityBadges[task.priority]}</div>
                      </div>

                      {/* Countdown Footer */}
                      <div className="flex items-center justify-between border-t border-slate-800/60 pt-2 text-xs">
                        <Badge variant={task.urgencyVariant} size="sm">
                          <Clock className="h-3 w-3" />
                          {task.countdownLabel}
                        </Badge>

                        <button
                          onClick={() => handleToggleTask(task)}
                          className="text-[11px] text-slate-400 hover:text-emerald-400 font-medium transition cursor-pointer flex items-center gap-1"
                        >
                          <CheckCircle2 className="h-3 w-3" /> Done
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
