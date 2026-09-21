import React, { useState } from 'react'
import {
  X,
  Loader2,
  Calendar as CalendarIcon,
  Trash2,
  CheckCircle2,
  Clock,
  BookOpen,
  FileText,
} from 'lucide-react'
import { Button } from '@/components/common/Button'
import { useSubjectsQuery } from '@/features/subjects'
import type { TaskWithSubject, TaskFormData, TaskPriority, TaskStatus, TaskType } from '../types'

interface TaskModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: TaskFormData) => Promise<unknown>
  onDelete?: (id: string) => Promise<unknown>
  initialData?: TaskWithSubject | null
  defaultStatus?: TaskStatus
  isSubmitting?: boolean
}

const TaskFormContent: React.FC<{
  initialData?: TaskWithSubject | null
  defaultStatus: TaskStatus
  onClose: () => void
  onSubmit: (data: TaskFormData) => Promise<unknown>
  onDelete?: (id: string) => Promise<unknown>
  isSubmitting: boolean
}> = ({ initialData, defaultStatus, onClose, onSubmit, onDelete, isSubmitting }) => {
  const { data: subjects = [] } = useSubjectsQuery()

  const [title, setTitle] = useState(initialData?.title || '')
  const [description, setDescription] = useState(initialData?.description || '')
  const [dueDate, setDueDate] = useState(
    initialData?.due_date ? initialData.due_date.slice(0, 16) : '',
  )
  const [priority, setPriority] = useState<TaskPriority>(initialData?.priority || 'med')
  const [status, setStatus] = useState<TaskStatus>(initialData?.status || defaultStatus)
  const [type, setType] = useState<TaskType>(initialData?.type || 'task')
  const [subjectId, setSubjectId] = useState<string>(initialData?.subject_id || '')
  const [error, setError] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      setError('Please provide a task title.')
      return
    }

    try {
      setError(null)
      await onSubmit({
        title: title.trim(),
        description: description.trim() || null,
        due_date: dueDate ? new Date(dueDate).toISOString() : null,
        priority,
        status,
        type,
        subject_id: subjectId || null,
      })
      onClose()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save task'
      setError(msg)
    }
  }

  const handleDelete = async () => {
    if (!initialData || !onDelete) return
    if (!confirmDelete) {
      setConfirmDelete(true)
      return
    }

    try {
      setIsDeleting(true)
      await onDelete(initialData.id)
      onClose()
    } catch (err) {
      console.error('Failed to delete task:', err)
      setIsDeleting(false)
      setConfirmDelete(false)
    }
  }

  const toggleDoneStatus = () => {
    setStatus(status === 'done' ? 'pending' : 'done')
  }

  return (
    <div className="relative w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl shadow-black/80 z-10 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div className="flex items-center gap-2">
          <h3 className="text-lg font-bold text-white">
            {initialData ? 'Task Details' : 'New Task'}
          </h3>
          {initialData && (
            <button
              type="button"
              onClick={toggleDoneStatus}
              className={`ml-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                status === 'done'
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  : 'bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {status === 'done' ? 'Completed' : 'Mark Done'}
            </button>
          )}
        </div>
        <button
          onClick={onClose}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        {/* Title */}
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">Task Title *</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Read Chapter 4 & finish problem set"
            required
            autoFocus
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        {/* Description */}
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5 flex items-center gap-1">
            <FileText className="h-3.5 w-3.5 text-slate-500" />
            Description & Notes
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add details, links, or instructions..."
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 resize-none"
          />
        </div>

        {/* Subject & Type Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Subject Selector */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5 flex items-center gap-1">
              <BookOpen className="h-3.5 w-3.5 text-slate-500" />
              Subject / Course
            </label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="">(Uncategorized / General)</option>
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))}
            </select>
          </div>

          {/* Type Selector */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5 flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-slate-500" />
              Task Type
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as TaskType)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 capitalize"
            >
              <option value="task">Regular Task</option>
              <option value="exam">Exam / Quiz</option>
              <option value="deadline">Hard Deadline</option>
            </select>
          </div>
        </div>

        {/* Priority & Status Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Priority */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Priority</label>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-slate-800 bg-slate-950 p-1">
              {(['low', 'med', 'high'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriority(p)}
                  className={`rounded-lg py-1.5 text-xs font-semibold capitalize transition cursor-pointer ${
                    priority === p
                      ? p === 'high'
                        ? 'bg-rose-600 text-white shadow-sm'
                        : p === 'med'
                          ? 'bg-amber-600 text-white shadow-sm'
                          : 'bg-slate-700 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Status */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="pending">Pending / To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="done">Done / Completed</option>
            </select>
          </div>
        </div>

        {/* Due Date */}
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5 flex items-center gap-1">
            <CalendarIcon className="h-3.5 w-3.5 text-slate-500" />
            Due Date & Time
          </label>
          <input
            type="datetime-local"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 [color-scheme:dark]"
          />
        </div>

        {/* Modal Footer */}
        <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between">
          {initialData && onDelete ? (
            <button
              type="button"
              onClick={handleDelete}
              disabled={isDeleting}
              className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                confirmDelete
                  ? 'bg-rose-600 text-white'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-rose-400'
              }`}
            >
              {isDeleting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
              {confirmDelete ? 'Confirm Delete' : 'Delete'}
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isSubmitting}
              icon={isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : undefined}
            >
              {isSubmitting ? 'Saving...' : initialData ? 'Save Changes' : 'Create Task'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  )
}

export const TaskModal: React.FC<TaskModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  onDelete,
  initialData,
  defaultStatus = 'pending',
  isSubmitting = false,
}) => {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <TaskFormContent
        key={initialData ? initialData.id : `new-${defaultStatus}`}
        initialData={initialData}
        defaultStatus={defaultStatus}
        onClose={onClose}
        onSubmit={onSubmit}
        onDelete={onDelete}
        isSubmitting={isSubmitting}
      />
    </div>
  )
}
