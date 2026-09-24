import React, { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Calendar,
  CheckCircle2,
  Circle,
  Timer,
  Brain,
  CalendarClock,
  ArrowRight,
  Plus,
} from 'lucide-react'
import { Card } from '@/components/common/Card'
import { Button } from '@/components/common/Button'
import { useTasksQuery, useUpdateTaskMutation } from '@/features/tasks'
import { useStudyBlocksQuery, useRecurringEventsQuery } from '@/features/calendar'
import { useReviewItemsQuery, isItemDue } from '@/features/reviews'
import { toDateKey } from '@/features/metrics/api/useMetricsData'
import type { TaskWithSubject } from '@/features/tasks/types'
import type { StudyBlockWithSubject, RecurringEventWithSubject } from '@/features/calendar/types'

interface AgendaItem {
  id: string
  title: string
  timeSortKey: string
  timeStr: string
  type: 'task' | 'study_block' | 'class' | 'review'
  subjectName: string
  subjectColor: string
  isDone?: boolean
  rawTask?: TaskWithSubject
  rawBlock?: StudyBlockWithSubject
}

export const TodayAgendaCard: React.FC = () => {
  const today = useMemo(() => new Date(), [])
  const todayKey = toDateKey(today)
  const currentDayOfWeek = today.getDay()

  const { data: tasks = [], isLoading: tasksLoading } = useTasksQuery()
  const { data: studyBlocks = [] } = useStudyBlocksQuery()
  const { data: recurringEvents = [] } = useRecurringEventsQuery()
  const { data: reviewItems = [] } = useReviewItemsQuery()
  const updateTaskMutation = useUpdateTaskMutation()

  const agendaItems = useMemo((): AgendaItem[] => {
    const items: AgendaItem[] = []

    // 1. Spaced Repetition Reviews due today
    reviewItems.forEach((rev) => {
      if (isItemDue(rev.next_review_date)) {
        items.push({
          id: `review-${rev.id}`,
          title: `Review: ${rev.title}`,
          timeSortKey: '08:00',
          timeStr: 'Due Today',
          type: 'review',
          subjectName: rev.subject?.name || 'General',
          subjectColor: rev.subject?.color || '#a855f7',
        })
      }
    })

    // 2. Study Blocks for today
    studyBlocks.forEach((block) => {
      try {
        const bStart = new Date(block.start_time)
        if (toDateKey(bStart) === todayKey) {
          const sTime = bStart.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          const eTime = new Date(block.end_time).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })
          items.push({
            id: `block-${block.id}`,
            title: block.task?.title
              ? `Focus on ${block.task.title}`
              : `${block.type === 'pomodoro' ? 'Pomodoro' : 'Study'} Block`,
            timeSortKey: bStart.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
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

    // 3. Recurring classes for today's day of week
    recurringEvents.forEach((ev: RecurringEventWithSubject) => {
      if (ev.day_of_week === currentDayOfWeek) {
        items.push({
          id: `class-${ev.id}`,
          title: ev.title,
          timeSortKey: ev.start_time,
          timeStr: `${ev.start_time.slice(0, 5)} - ${ev.end_time.slice(0, 5)}`,
          type: 'class',
          subjectName: ev.subject?.name || 'Class',
          subjectColor: ev.subject?.color || '#06b6d4',
        })
      }
    })

    // 4. Tasks due today or overdue pending tasks
    tasks.forEach((task) => {
      if (!task.due_date) return
      try {
        const dKey = toDateKey(new Date(task.due_date))
        if (dKey === todayKey || (dKey < todayKey && task.status !== 'done')) {
          const isOverdue = dKey < todayKey
          items.push({
            id: `task-${task.id}`,
            title: task.title,
            timeSortKey: isOverdue ? '00:00' : '12:00',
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

    // Sort: earlier timeSortKey first
    return items.sort((a, b) => a.timeSortKey.localeCompare(b.timeSortKey))
  }, [studyBlocks, recurringEvents, tasks, reviewItems, todayKey, currentDayOfWeek])

  const handleToggleTask = async (task: TaskWithSubject) => {
    const nextStatus = task.status === 'done' ? 'pending' : 'done'
    await updateTaskMutation.mutateAsync({
      id: task.id,
      data: { status: nextStatus },
    })
  }

  return (
    <Card className="p-5 border-slate-800 bg-slate-900/40 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Calendar className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Today's Agenda</h3>
            <p className="text-[11px] text-slate-400">
              {today.toLocaleDateString([], {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
              })}
            </p>
          </div>
        </div>

        <Link
          to="/calendar"
          className="text-xs text-slate-400 hover:text-indigo-400 flex items-center gap-1 transition"
        >
          Calendar <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      {/* Agenda List */}
      {tasksLoading ? (
        <div className="py-8 text-center text-xs text-slate-500 animate-pulse">
          Loading agenda...
        </div>
      ) : agendaItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-center rounded-xl border border-dashed border-slate-800 bg-slate-950/20 p-4">
          <Calendar className="h-6 w-6 text-slate-600 mb-2" />
          <h4 className="text-xs font-medium text-slate-300">Agenda is clear today</h4>
          <p className="text-[11px] text-slate-500 mt-1 max-w-xs">
            No scheduled classes or deadlines for today.
          </p>
          <div className="mt-3 flex items-center gap-2">
            <Link to="/calendar">
              <Button variant="secondary" size="sm" className="text-xs" icon={<Plus className="h-3.5 w-3.5" />}>
                Schedule
              </Button>
            </Link>
            <Link to="/timer">
              <Button variant="primary" size="sm" className="text-xs" icon={<Timer className="h-3.5 w-3.5" />}>
                Timer
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="max-h-80 overflow-y-auto space-y-2 pr-0.5">
          {agendaItems.map((item) => {
            const isTask = item.type === 'task'
            const isBlock = item.type === 'study_block'
            const isReview = item.type === 'review'

            return (
              <div
                key={item.id}
                className={`flex items-center justify-between gap-2.5 rounded-lg border p-2.5 transition ${
                  item.isDone
                    ? 'border-slate-800/40 bg-slate-950/20 opacity-60'
                    : 'border-slate-800/80 bg-slate-950/40 hover:border-slate-700/80'
                }`}
              >
                {/* Left indicator & text */}
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  {isTask && item.rawTask ? (
                    <button
                      type="button"
                      onClick={() => handleToggleTask(item.rawTask!)}
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition cursor-pointer ${
                        item.isDone
                          ? 'border-emerald-500 bg-emerald-500 text-white'
                          : 'border-slate-700 hover:border-indigo-400 bg-slate-800/80'
                      }`}
                      title={item.isDone ? 'Mark as incomplete' : 'Mark as complete'}
                    >
                      {item.isDone ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <Circle className="h-2.5 w-2.5 text-slate-500" />
                      )}
                    </button>
                  ) : isBlock ? (
                    <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-indigo-500/15 text-indigo-400">
                      <Timer className="h-3 w-3" />
                    </div>
                  ) : isReview ? (
                    <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-purple-500/15 text-purple-400">
                      <Brain className="h-3 w-3" />
                    </div>
                  ) : (
                    <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-cyan-500/15 text-cyan-400">
                      <CalendarClock className="h-3 w-3" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-xs font-medium truncate ${
                        item.isDone ? 'line-through text-slate-500' : 'text-slate-200'
                      }`}
                    >
                      {item.title}
                    </p>
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mt-0.5">
                      <span
                        className="h-1.5 w-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.subjectColor }}
                      />
                      <span className="truncate">{item.subjectName}</span>
                    </div>
                  </div>
                </div>

                {/* Right time & trigger */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-mono text-[10px] text-slate-400 bg-slate-800/80 px-1.5 py-0.5 rounded">
                    {item.timeStr}
                  </span>

                  {isBlock && (
                    <Link to="/timer">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-[11px] text-indigo-400 hover:text-indigo-300 py-0.5 px-1.5"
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
                        className="text-[11px] text-purple-400 hover:text-purple-300 py-0.5 px-1.5"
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
  )
}
