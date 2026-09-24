import React, { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, Clock, CheckCircle2, ArrowRight } from 'lucide-react'
import { Card } from '@/components/common/Card'
import { Badge } from '@/components/common/Badge'
import { useTasksQuery, useUpdateTaskMutation } from '@/features/tasks'
import type { TaskWithSubject } from '@/features/tasks/types'

export const UpcomingDeadlinesCard: React.FC = () => {
  const { data: tasks = [], isLoading } = useTasksQuery()
  const updateTaskMutation = useUpdateTaskMutation()

  const today = useMemo(() => new Date(), [])

  const deadlines = useMemo(() => {
    const next7Days = new Date(today)
    next7Days.setDate(today.getDate() + 7)
    next7Days.setHours(23, 59, 59, 999)

    return tasks
      .filter((t) => {
        if (t.status === 'done') return false
        if (!t.due_date) return false
        try {
          const d = new Date(t.due_date)
          return d <= next7Days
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
    <Card className="p-5 border-slate-800 bg-slate-900/40 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-white">Upcoming Deadlines</h3>
              {deadlines.length > 0 && (
                <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] font-mono text-slate-400">
                  {deadlines.length}
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400">Next 7 days & overdue exams/tasks</p>
          </div>
        </div>

        <Link
          to="/tasks"
          className="text-xs text-slate-400 hover:text-indigo-400 flex items-center gap-1 transition"
        >
          All Tasks <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="py-8 text-center text-xs text-slate-500 animate-pulse">
          Loading deadlines...
        </div>
      ) : deadlines.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-500 rounded-xl border border-dashed border-slate-800 bg-slate-950/20 p-4">
          <CheckCircle2 className="h-6 w-6 text-emerald-500/60 mx-auto mb-1.5" />
          <p className="font-medium text-slate-300">No urgent deadlines</p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            No exams or assignments due within the next 7 days.
          </p>
        </div>
      ) : (
        <div className="max-h-72 overflow-y-auto space-y-2 pr-0.5">
          {deadlines.map((task) => {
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

                  <div className="shrink-0">{priorityBadges[task.priority]}</div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-800/60 pt-2 text-xs">
                  <Badge variant={task.urgencyVariant} size="sm">
                    <Clock className="h-3 w-3" />
                    {task.countdownLabel}
                  </Badge>

                  <button
                    type="button"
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
  )
}
