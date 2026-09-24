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

export interface TimelineItem {
  id: string
  title: string
  timeSortKey: string
  timeDisplay: string
  type: 'class' | 'study_block' | 'task' | 'review'
  subjectName: string
  subjectColor: string
  isDone?: boolean
  isCurrent?: boolean
  rawTask?: TaskWithSubject
  rawBlock?: StudyBlockWithSubject
}

export const DayStreamTimeline: React.FC = () => {
  const today = useMemo(() => new Date(), [])
  const todayKey = toDateKey(today)
  const currentDayOfWeek = today.getDay()
  const currentHours = today.getHours()
  const currentMinutes = today.getMinutes()
  const currentTotalMinutes = currentHours * 60 + currentMinutes

  const { data: tasks = [], isLoading: tasksLoading } = useTasksQuery()
  const { data: studyBlocks = [] } = useStudyBlocksQuery()
  const { data: recurringEvents = [] } = useRecurringEventsQuery()
  const { data: reviewItems = [] } = useReviewItemsQuery()
  const updateTaskMutation = useUpdateTaskMutation()

  const items = useMemo((): TimelineItem[] => {
    const list: TimelineItem[] = []

    // 1. Recurring classes for today
    recurringEvents.forEach((ev: RecurringEventWithSubject) => {
      if (ev.day_of_week === currentDayOfWeek) {
        const startH = parseInt(ev.start_time.slice(0, 2), 10)
        const startM = parseInt(ev.start_time.slice(3, 5), 10)
        const endH = parseInt(ev.end_time.slice(0, 2), 10)
        const endM = parseInt(ev.end_time.slice(3, 5), 10)

        const startTotal = startH * 60 + startM
        const endTotal = endH * 60 + endM
        const isCurrent = currentTotalMinutes >= startTotal && currentTotalMinutes <= endTotal
        const isPast = currentTotalMinutes > endTotal

        list.push({
          id: `class-${ev.id}`,
          title: ev.title,
          timeSortKey: ev.start_time,
          timeDisplay: `${ev.start_time.slice(0, 5)} - ${ev.end_time.slice(0, 5)}`,
          type: 'class',
          subjectName: ev.subject?.name || 'Class',
          subjectColor: ev.subject?.color || '#06b6d4',
          isDone: isPast,
          isCurrent,
        })
      }
    })

    // 2. Scheduled study blocks for today
    studyBlocks.forEach((block) => {
      try {
        const bStart = new Date(block.start_time)
        const bEnd = new Date(block.end_time)
        if (toDateKey(bStart) === todayKey) {
          const sTime = bStart.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
          const eTime = bEnd.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })

          const startTotal = bStart.getHours() * 60 + bStart.getMinutes()
          const endTotal = bEnd.getHours() * 60 + bEnd.getMinutes()
          const isCurrent = currentTotalMinutes >= startTotal && currentTotalMinutes <= endTotal
          const isPast = currentTotalMinutes > endTotal

          list.push({
            id: `block-${block.id}`,
            title: block.task?.title
              ? `Focus: ${block.task.title}`
              : `${block.type === 'pomodoro' ? 'Pomodoro' : 'Study'} Block`,
            timeSortKey: sTime,
            timeDisplay: `${sTime} - ${eTime}`,
            type: 'study_block',
            subjectName: block.subject?.name || 'General Study',
            subjectColor: block.subject?.color || '#6366f1',
            isDone: isPast,
            isCurrent,
            rawBlock: block,
          })
        }
      } catch {
        // ignore date error
      }
    })

    // 3. Spaced Repetition Reviews due today
    reviewItems.forEach((rev) => {
      if (isItemDue(rev.next_review_date)) {
        list.push({
          id: `review-${rev.id}`,
          title: `Review: ${rev.title}`,
          timeSortKey: '08:00', // Group at start of day review window
          timeDisplay: 'Due Today',
          type: 'review',
          subjectName: rev.subject?.name || 'Review',
          subjectColor: rev.subject?.color || '#a855f7',
          isDone: false,
        })
      }
    })

    // 4. Tasks due today or overdue
    tasks.forEach((task) => {
      if (!task.due_date) return
      try {
        const dKey = toDateKey(new Date(task.due_date))
        if (dKey === todayKey || (dKey < todayKey && task.status !== 'done')) {
          const isOverdue = dKey < todayKey
          const taskDate = new Date(task.due_date)
          const timeStr = isOverdue
            ? 'Overdue'
            : taskDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })

          list.push({
            id: `task-${task.id}`,
            title: task.title,
            timeSortKey: isOverdue ? '00:00' : timeStr,
            timeDisplay: isOverdue ? 'Overdue' : `Due ${timeStr}`,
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

    // Sort chronologically by timeSortKey
    return list.sort((a, b) => a.timeSortKey.localeCompare(b.timeSortKey))
  }, [studyBlocks, recurringEvents, tasks, reviewItems, todayKey, currentDayOfWeek, currentTotalMinutes])

  const handleToggleTask = async (task: TaskWithSubject) => {
    const nextStatus = task.status === 'done' ? 'pending' : 'done'
    await updateTaskMutation.mutateAsync({
      id: task.id,
      data: { status: nextStatus },
    })
  }

  return (
    <Card className="p-5 border-slate-800 bg-slate-900/40 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Calendar className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Today's Schedule & Timeline</h3>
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
              Full Calendar <ArrowRight className="h-3 w-3 ml-1" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Timeline Stream */}
      {tasksLoading ? (
        <div className="py-12 text-center text-xs text-slate-500 animate-pulse">
          Loading schedule timeline...
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-center rounded-xl border border-dashed border-slate-800 bg-slate-950/20 p-6">
          <Calendar className="h-7 w-7 text-slate-600 mb-2" />
          <h4 className="text-xs font-medium text-slate-300">Your agenda is clear today</h4>
          <p className="text-xs text-slate-500 mt-1 max-w-sm">
            Schedule a focused study block on the calendar or jump right into a focus timer.
          </p>
          <div className="mt-4 flex items-center gap-2">
            <Link to="/calendar">
              <Button variant="secondary" size="sm" className="text-xs" icon={<Plus className="h-3.5 w-3.5" />}>
                Schedule Block
              </Button>
            </Link>
            <Link to="/timer">
              <Button variant="primary" size="sm" className="text-xs" icon={<Timer className="h-3.5 w-3.5" />}>
                Start Timer
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-px before:bg-slate-800">
          {items.map((item) => {
            const isTask = item.type === 'task'
            const isBlock = item.type === 'study_block'
            const isReview = item.type === 'review'

            return (
              <div key={item.id} className="relative group">
                {/* Node icon on the timeline rail */}
                <div className="absolute -left-6 top-3 flex items-center justify-center">
                  {item.isCurrent ? (
                    <span className="relative flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-indigo-500 border border-slate-950" />
                    </span>
                  ) : item.isDone ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 bg-slate-950 rounded-full" />
                  ) : (
                    <span
                      className="h-2.5 w-2.5 rounded-full border-2 bg-slate-950"
                      style={{ borderColor: item.subjectColor || '#64748b' }}
                    />
                  )}
                </div>

                {/* Timeline Card */}
                <div
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3 transition ${
                    item.isCurrent
                      ? 'border-indigo-500/40 bg-indigo-950/20 shadow-sm shadow-indigo-500/5'
                      : item.isDone
                        ? 'border-slate-800/40 bg-slate-950/20 opacity-60'
                        : 'border-slate-800/80 bg-slate-950/40 hover:border-slate-700/80'
                  }`}
                >
                  {/* Left info */}
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Action or Type badge */}
                    {isTask && item.rawTask ? (
                      <button
                        type="button"
                        onClick={() => handleToggleTask(item.rawTask!)}
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition cursor-pointer ${
                          item.isDone
                            ? 'border-emerald-500 bg-emerald-500 text-white'
                            : 'border-slate-700 hover:border-indigo-400 bg-slate-800/80'
                        }`}
                        title={item.isDone ? 'Mark as pending' : 'Mark as completed'}
                      >
                        {item.isDone ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <Circle className="h-3 w-3 text-slate-500" />
                        )}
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
                      <div className="flex items-center gap-2">
                        <p
                          className={`text-xs font-medium truncate ${
                            item.isDone ? 'line-through text-slate-500' : 'text-slate-100'
                          }`}
                        >
                          {item.title}
                        </p>
                        {item.isCurrent && (
                          <span className="rounded bg-indigo-500/20 px-1.5 py-0.2 text-[10px] font-semibold text-indigo-300 uppercase tracking-wide">
                            Now
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-0.5">
                        <span
                          className="h-1.5 w-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.subjectColor }}
                        />
                        <span className="truncate">{item.subjectName}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right time & trigger */}
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-[11px] text-slate-400 bg-slate-800/80 px-2 py-0.5 rounded">
                      {item.timeDisplay}
                    </span>

                    {isBlock && (
                      <Link to="/timer">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-xs text-indigo-400 hover:text-indigo-300 py-0.5 px-2"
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
              </div>
            )
          })}
        </div>
      )}
    </Card>
  )
}
