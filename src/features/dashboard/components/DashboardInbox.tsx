import React, { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Inbox,
  CheckCircle2,
  Circle,
  Trash2,
  ArrowRight,
  CornerDownLeft,
  Loader2,
  ChevronDown,
  ChevronRight,
} from 'lucide-react'
import { Card } from '@/components/common/Card'
import { Badge } from '@/components/common/Badge'
import {
  useTasksQuery,
  useCreateTaskMutation,
  useToggleTaskStatusMutation,
  useDeleteTaskMutation,
} from '@/features/tasks'
import type { TaskWithSubject } from '@/features/tasks/types'

export const DashboardInbox: React.FC = () => {
  const { data: tasks = [], isLoading } = useTasksQuery()
  const createTaskMutation = useCreateTaskMutation()
  const toggleStatusMutation = useToggleTaskStatusMutation()
  const deleteTaskMutation = useDeleteTaskMutation()

  const [inputTitle, setInputTitle] = useState('')
  const [showCompleted, setShowCompleted] = useState(false)

  // Unscheduled pending tasks (no due_date, status !== 'done')
  const inboxTasks = useMemo(() => {
    return tasks.filter((t) => !t.due_date && t.status !== 'done')
  }, [tasks])

  // Completed unscheduled tasks
  const completedInboxTasks = useMemo(() => {
    return tasks.filter((t) => !t.due_date && t.status === 'done').slice(0, 10)
  }, [tasks])

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    const title = inputTitle.trim()
    if (!title) return

    setInputTitle('')
    try {
      await createTaskMutation.mutateAsync({
        title,
        priority: 'med',
        status: 'pending',
        type: 'task',
        subject_id: null,
        due_date: null,
      })
    } catch (err) {
      console.error('Failed to add inbox task:', err)
      setInputTitle(title)
    }
  }

  const handleToggle = (task: TaskWithSubject) => {
    const nextStatus = task.status === 'done' ? 'pending' : 'done'
    toggleStatusMutation.mutate({ id: task.id, status: nextStatus })
  }

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    deleteTaskMutation.mutate(id)
  }

  return (
    <Card className="p-5 border-slate-800 bg-slate-900/40 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Inbox className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-white">Inbox</h3>
              {inboxTasks.length > 0 && (
                <Badge variant="indigo" size="sm">
                  {inboxTasks.length}
                </Badge>
              )}
            </div>
            <p className="text-[11px] text-slate-400">Quick capture & unassigned tasks</p>
          </div>
        </div>

        <Link
          to="/tasks"
          className="text-xs text-slate-400 hover:text-indigo-400 flex items-center gap-1 transition"
        >
          Tasks <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      {/* Quick capture input */}
      <form onSubmit={handleQuickAdd} className="relative flex items-center">
        <input
          type="text"
          value={inputTitle}
          onChange={(e) => setInputTitle(e.target.value)}
          placeholder="Capture task or thought... [Enter]"
          disabled={createTaskMutation.isPending}
          className="w-full rounded-lg border border-slate-800 bg-slate-950/70 py-1.5 pl-3 pr-8 text-xs text-white placeholder-slate-500 transition-all focus:border-indigo-500 focus:bg-slate-950 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-50"
        />
        {inputTitle.trim() && (
          <button
            type="submit"
            disabled={createTaskMutation.isPending}
            className="absolute right-2 text-slate-400 hover:text-indigo-400 transition cursor-pointer p-0.5"
            title="Add to inbox"
          >
            {createTaskMutation.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-400" />
            ) : (
              <CornerDownLeft className="h-3.5 w-3.5" />
            )}
          </button>
        )}
      </form>

      {/* Items list */}
      {isLoading ? (
        <div className="py-6 text-center text-xs text-slate-500 animate-pulse">
          Loading inbox...
        </div>
      ) : inboxTasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-6 text-center rounded-xl border border-dashed border-slate-800 bg-slate-950/20 px-4">
          <CheckCircle2 className="h-6 w-6 text-emerald-500/60 mb-1.5" />
          <p className="text-xs font-medium text-slate-300">Inbox Zero</p>
          <p className="text-[11px] text-slate-500 mt-0.5 max-w-xs">
            No unorganized tasks. Use the input above to capture thoughts on the fly.
          </p>
        </div>
      ) : (
        <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
          {inboxTasks.map((task) => (
            <div
              key={task.id}
              className="group flex items-center justify-between gap-2.5 rounded-lg border border-slate-800/80 bg-slate-950/40 p-2.5 hover:border-slate-700/80 transition"
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => handleToggle(task)}
                  className="shrink-0 text-slate-500 hover:text-emerald-400 transition cursor-pointer"
                  title="Mark as done"
                >
                  <Circle className="h-4 w-4" />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-slate-200 truncate">{task.title}</p>
                  {task.subject && (
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mt-0.5">
                      <span
                        className="h-1.5 w-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: task.subject.color }}
                      />
                      <span className="truncate">{task.subject.name}</span>
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => handleDelete(task.id, e)}
                className="opacity-0 group-hover:opacity-100 p-1 text-slate-500 hover:text-rose-400 transition cursor-pointer shrink-0"
                title="Delete task"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Completed toggle */}
      {completedInboxTasks.length > 0 && (
        <div className="border-t border-slate-800/60 pt-2">
          <button
            type="button"
            onClick={() => setShowCompleted(!showCompleted)}
            className="flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-400 transition cursor-pointer"
          >
            {showCompleted ? (
              <ChevronDown className="h-3 w-3" />
            ) : (
              <ChevronRight className="h-3 w-3" />
            )}
            <span>Completed ({completedInboxTasks.length})</span>
          </button>

          {showCompleted && (
            <div className="mt-2 space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {completedInboxTasks.map((task) => (
                <div
                  key={task.id}
                  className="group flex items-center justify-between gap-2.5 rounded-lg border border-slate-800/40 bg-slate-950/20 p-2 opacity-60 hover:opacity-100 transition"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => handleToggle(task)}
                      className="shrink-0 text-emerald-400 hover:text-slate-400 transition cursor-pointer"
                      title="Mark as incomplete"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                    </button>
                    <p className="text-xs text-slate-400 line-through truncate">{task.title}</p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handleDelete(task.id, e)}
                    className="opacity-0 group-hover:opacity-100 p-1 text-slate-500 hover:text-rose-400 transition cursor-pointer shrink-0"
                    title="Delete task"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </Card>
  )
}
