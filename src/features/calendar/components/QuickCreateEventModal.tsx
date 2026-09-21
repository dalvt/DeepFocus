import React, { useState } from 'react'
import { X, Clock, BookOpen, CheckSquare, Loader2 } from 'lucide-react'
import { Button } from '@/components/common/Button'
import { useSubjectsQuery } from '@/features/subjects'
import { useTasksQuery } from '@/features/tasks'
import { useCreateStudyBlockMutation } from '../api/useCalendarData'
import { useCreateTaskMutation } from '@/features/tasks'
import type { StudyBlockType, TaskPriority, TaskType } from '@/types/database.types'

interface QuickCreateEventModalProps {
  isOpen: boolean
  onClose: () => void
  initialDate: Date | null
  initialHour?: number
}

const QuickCreateFormContent: React.FC<{
  initialDate: Date
  initialHour?: number
  onClose: () => void
}> = ({ initialDate, initialHour, onClose }) => {
  const { data: subjects = [] } = useSubjectsQuery()
  const { data: tasks = [] } = useTasksQuery()

  const createStudyBlockMutation = useCreateStudyBlockMutation()
  const createTaskMutation = useCreateTaskMutation()

  const [activeTab, setActiveTab] = useState<'study_block' | 'task'>('study_block')

  // Setup default times
  const startDate = new Date(initialDate)
  if (initialHour !== undefined) {
    startDate.setHours(initialHour, 0, 0, 0)
  } else {
    // Default to next full hour
    const now = new Date()
    startDate.setHours(now.getHours() + 1, 0, 0, 0)
  }

  const endDate = new Date(startDate.getTime() + 60 * 60 * 1000) // 1 hour duration

  const formatForInput = (d: Date) => {
    const pad = (n: number) => String(n).padStart(2, '0')
    const y = d.getFullYear()
    const m = pad(d.getMonth() + 1)
    const day = pad(d.getDate())
    const h = pad(d.getHours())
    const min = pad(d.getMinutes())
    return `${y}-${m}-${day}T${h}:${min}`
  }

  // Study block state
  const [subjectId, setSubjectId] = useState<string>(subjects[0]?.id || '')
  const [startTime, setStartTime] = useState<string>(formatForInput(startDate))
  const [endTime, setEndTime] = useState<string>(formatForInput(endDate))
  const [blockType, setBlockType] = useState<StudyBlockType>('pomodoro')
  const [planned, setPlanned] = useState<boolean>(true)
  const [linkedTaskId, setLinkedTaskId] = useState<string>('')

  // Task state
  const [taskTitle, setTaskTitle] = useState('')
  const [taskDueDate, setTaskDueDate] = useState<string>(formatForInput(startDate))
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('med')
  const [taskType, setTaskType] = useState<TaskType>('task')

  const [error, setError] = useState<string | null>(null)

  const isSubmitting = createStudyBlockMutation.isPending || createTaskMutation.isPending

  const handleStudyBlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!subjectId) {
      setError('Please select a subject for your study block.')
      return
    }

    if (new Date(endTime) <= new Date(startTime)) {
      setError('End time must be after start time.')
      return
    }

    try {
      setError(null)
      await createStudyBlockMutation.mutateAsync({
        subject_id: subjectId,
        task_id: linkedTaskId || null,
        start_time: new Date(startTime).toISOString(),
        end_time: new Date(endTime).toISOString(),
        planned,
        type: blockType,
      })
      onClose()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to schedule study block')
    }
  }

  const handleTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!taskTitle.trim()) {
      setError('Please provide a task title.')
      return
    }

    try {
      setError(null)
      await createTaskMutation.mutateAsync({
        title: taskTitle.trim(),
        subject_id: subjectId || null,
        due_date: taskDueDate ? new Date(taskDueDate).toISOString() : null,
        priority: taskPriority,
        type: taskType,
        status: 'pending',
      })
      onClose()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create task')
    }
  }

  return (
    <div className="relative w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl shadow-black/80 z-10 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
      {/* Header & Close */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-bold text-white">Schedule Calendar Entry</h3>
          <p className="text-xs text-slate-400">
            {initialDate.toLocaleDateString(undefined, {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            })}
          </p>
        </div>
        <button
          onClick={onClose}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Tabs */}
      <div className="mt-4 grid grid-cols-2 rounded-xl bg-slate-950 p-1 border border-slate-800">
        <button
          type="button"
          onClick={() => {
            setActiveTab('study_block')
            setError(null)
          }}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition cursor-pointer ${
            activeTab === 'study_block'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Clock className="h-3.5 w-3.5" />
          Study Block
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab('task')
            setError(null)
          }}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition cursor-pointer ${
            activeTab === 'task'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <CheckSquare className="h-3.5 w-3.5" />
          Task / Exam
        </button>
      </div>

      {error && (
        <div className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Form: Study Block */}
      {activeTab === 'study_block' && (
        <form onSubmit={handleStudyBlockSubmit} className="mt-4 space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1 flex items-center gap-1">
              <BookOpen className="h-3.5 w-3.5 text-slate-500" />
              Subject *
            </label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
            >
              <option value="" disabled>
                Select a subject
              </option>
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Start Time *</label>
              <input
                type="datetime-local"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none [color-scheme:dark]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">End Time *</label>
              <input
                type="datetime-local"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none [color-scheme:dark]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Block Type</label>
              <select
                value={blockType}
                onChange={(e) => setBlockType(e.target.value as StudyBlockType)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none capitalize"
              >
                <option value="pomodoro">Pomodoro (Intervals)</option>
                <option value="manual">Manual Flow Time</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Planned</label>
              <label className="flex items-center gap-2 mt-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={planned}
                  onChange={(e) => setPlanned(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-950 text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-xs text-slate-300">Scheduled in advance</span>
              </label>
            </div>
          </div>

          {/* Optional Linked Task */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Link to Task (Optional)
            </label>
            <select
              value={linkedTaskId}
              onChange={(e) => setLinkedTaskId(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
            >
              <option value="">(No specific task linked)</option>
              {tasks
                .filter((t) => t.status !== 'done')
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
            </select>
          </div>

          <div className="mt-5 pt-3 border-t border-slate-800 flex items-center justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isSubmitting}
              icon={isSubmitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : undefined}
            >
              {isSubmitting ? 'Scheduling...' : 'Schedule Study Block'}
            </Button>
          </div>
        </form>
      )}

      {/* Form: Task / Deadline */}
      {activeTab === 'task' && (
        <form onSubmit={handleTaskSubmit} className="mt-4 space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Task Title *</label>
            <input
              type="text"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="e.g. Linear Algebra Midterm, Research Paper"
              required
              autoFocus
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Subject</label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
              >
                <option value="">(Uncategorized)</option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Type</label>
              <select
                value={taskType}
                onChange={(e) => setTaskType(e.target.value as TaskType)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none capitalize"
              >
                <option value="task">Regular Task</option>
                <option value="exam">Exam / Test</option>
                <option value="deadline">Hard Deadline</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Due Date/Time</label>
              <input
                type="datetime-local"
                value={taskDueDate}
                onChange={(e) => setTaskDueDate(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none [color-scheme:dark]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Priority</label>
              <select
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none capitalize"
              >
                <option value="low">Low</option>
                <option value="med">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          <div className="mt-5 pt-3 border-t border-slate-800 flex items-center justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isSubmitting}
              icon={isSubmitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : undefined}
            >
              {isSubmitting ? 'Creating...' : 'Create Task'}
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}

export const QuickCreateEventModal: React.FC<QuickCreateEventModalProps> = ({
  isOpen,
  onClose,
  initialDate,
  initialHour,
}) => {
  if (!isOpen || !initialDate) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      <QuickCreateFormContent
        key={`${initialDate.toISOString()}-${initialHour ?? 'any'}`}
        initialDate={initialDate}
        initialHour={initialHour}
        onClose={onClose}
      />
    </div>
  )
}
