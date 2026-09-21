import React from 'react'
import { CheckCircle2, Circle, Clock, AlertTriangle, FileText, AlertCircle } from 'lucide-react'
import { Card } from '@/components/common/Card'
import { Badge } from '@/components/common/Badge'
import type { TaskWithSubject, TaskStatus } from '../types'

interface TaskCardProps {
  task: TaskWithSubject
  onEdit: (task: TaskWithSubject) => void
  onToggleStatus: (id: string, newStatus: TaskStatus) => void
}

export const TaskCard: React.FC<TaskCardProps> = ({ task, onEdit, onToggleStatus }) => {
  const isDone = task.status === 'done'
  const isOverdue = task.due_date && new Date(task.due_date) < new Date() && !isDone

  const formatDueDate = (dateStr: string | null) => {
    if (!dateStr) return null
    const date = new Date(dateStr)
    const now = new Date()
    const isToday =
      date.getDate() === now.getDate() &&
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear()

    if (isToday) {
      return `Today at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
    }

    return date.toLocaleDateString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const handleToggleClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    const nextStatus: TaskStatus = isDone ? 'pending' : 'done'
    onToggleStatus(task.id, nextStatus)
  }

  const priorityBadges = {
    high: <Badge variant="rose">High</Badge>,
    med: <Badge variant="amber">Medium</Badge>,
    low: <Badge variant="slate">Low</Badge>,
  }

  const typeIcons = {
    task: <FileText className="h-3 w-3 text-slate-400" />,
    exam: <AlertTriangle className="h-3 w-3 text-rose-400" />,
    deadline: <AlertCircle className="h-3 w-3 text-amber-400" />,
  }

  return (
    <Card
      onClick={() => onEdit(task)}
      className="group relative cursor-pointer border-slate-800 bg-slate-900/60 p-4 transition-all hover:border-slate-700 hover:bg-slate-900/90 active:scale-[0.99]"
    >
      <div className="flex items-start gap-3">
        {/* Clickable Status Checkbox */}
        <button
          type="button"
          onClick={handleToggleClick}
          className="mt-0.5 shrink-0 rounded-full p-0.5 text-slate-500 hover:text-indigo-400 transition cursor-pointer"
          title={isDone ? 'Mark as incomplete' : 'Mark as done'}
        >
          {isDone ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-400 fill-emerald-500/20" />
          ) : (
            <Circle className="h-5 w-5 group-hover:border-indigo-400" />
          )}
        </button>

        {/* Task Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h4
              className={`text-sm font-semibold truncate transition ${
                isDone
                  ? 'line-through text-slate-500'
                  : 'text-slate-100 group-hover:text-indigo-300'
              }`}
            >
              {task.title}
            </h4>

            <div className="flex items-center gap-1.5 shrink-0">
              {priorityBadges[task.priority]}
            </div>
          </div>

          {task.description && (
            <p className="mt-1 text-xs text-slate-400 line-clamp-2">{task.description}</p>
          )}

          {/* Tags & Meta Row */}
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            {/* Subject Pill */}
            {task.subject ? (
              <span
                className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium border"
                style={{
                  backgroundColor: `${task.subject.color}15`,
                  borderColor: `${task.subject.color}35`,
                  color: task.subject.color,
                }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: task.subject.color }}
                />
                {task.subject.name}
              </span>
            ) : (
              <span className="inline-flex items-center rounded-md bg-slate-800 px-2 py-0.5 text-[11px] text-slate-400">
                General
              </span>
            )}

            {/* Type Indicator */}
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 capitalize">
              {typeIcons[task.type]}
              {task.type}
            </span>

            {/* Due Date Indicator */}
            {task.due_date && (
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-medium ml-auto ${
                  isOverdue ? 'text-rose-400' : 'text-slate-400'
                }`}
              >
                <Clock className="h-3 w-3" />
                {formatDueDate(task.due_date)}
                {isOverdue && <span className="font-bold text-rose-400">• Overdue</span>}
              </span>
            )}
          </div>
        </div>
      </div>
    </Card>
  )
}
