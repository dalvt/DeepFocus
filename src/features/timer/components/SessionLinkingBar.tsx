import React from 'react'
import { BookOpen, CheckSquare, Calendar, X } from 'lucide-react'
import type { SubjectWithStats } from '@/features/subjects/types'
import type { TaskWithSubject } from '@/features/tasks/types'
import type { StudyBlockWithSubject } from '@/features/calendar/types'

interface SessionLinkingBarProps {
  subjects: SubjectWithStats[]
  tasks: TaskWithSubject[]
  studyBlocks: StudyBlockWithSubject[]
  selectedSubjectId: string
  selectedTaskId: string | null
  selectedStudyBlockId: string | null
  onSelectSubject: (id: string) => void
  onSelectTask: (id: string | null) => void
  onSelectStudyBlock: (id: string | null) => void
  disabled?: boolean
}

export const SessionLinkingBar: React.FC<SessionLinkingBarProps> = ({
  subjects,
  tasks,
  studyBlocks,
  selectedSubjectId,
  selectedTaskId,
  selectedStudyBlockId,
  onSelectSubject,
  onSelectTask,
  onSelectStudyBlock,
  disabled = false,
}) => {
  // Filter tasks to active (pending or in_progress)
  // If a subject is chosen, show tasks for that subject first, plus uncategorized tasks
  const availableTasks = tasks.filter(
    (t) =>
      t.status !== 'done' &&
      (!t.subject_id || !selectedSubjectId || t.subject_id === selectedSubjectId),
  )

  // Filter study blocks for today
  const todayStr = new Date().toDateString()
  const todayBlocks = studyBlocks.filter((b) => {
    try {
      return new Date(b.start_time).toDateString() === todayStr
    } catch {
      return false
    }
  })

  const handleStudyBlockChange = (blockId: string) => {
    if (!blockId) {
      onSelectStudyBlock(null)
      return
    }
    onSelectStudyBlock(blockId)

    const block = todayBlocks.find((b) => b.id === blockId)
    if (block) {
      if (block.subject_id) {
        onSelectSubject(block.subject_id)
      }
      if (block.task_id) {
        onSelectTask(block.task_id)
      }
    }
  }

  const handleTaskChange = (taskId: string) => {
    if (!taskId) {
      onSelectTask(null)
      return
    }
    onSelectTask(taskId)

    const task = tasks.find((t) => t.id === taskId)
    if (task?.subject_id) {
      onSelectSubject(task.subject_id)
    }
  }

  const activeSubject = subjects.find((s) => s.id === selectedSubjectId)
  const activeTask = tasks.find((t) => t.id === selectedTaskId)
  const activeBlock = todayBlocks.find((b) => b.id === selectedStudyBlockId)

  const formatBlockTime = (block: StudyBlockWithSubject) => {
    try {
      const s = new Date(block.start_time).toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      })
      const e = new Date(block.end_time).toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      })
      return `${s} - ${e}`
    } catch {
      return 'Scheduled Block'
    }
  }

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 backdrop-blur-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Focus Session Context
        </span>
        {disabled && (
          <span className="text-[11px] font-medium text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">
            Session in progress
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* 1. Subject Selector (Mandatory) */}
        <div className="space-y-1">
          <label className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5 text-indigo-400" />
            Subject <span className="text-rose-400">*</span>
          </label>
          <div className="relative">
            <select
              value={selectedSubjectId}
              onChange={(e) => onSelectSubject(e.target.value)}
              disabled={disabled || subjects.length === 0}
              className="w-full appearance-none rounded-xl border border-slate-700 bg-slate-800/90 py-2 pl-3 pr-8 text-xs font-medium text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-60 cursor-pointer"
            >
              {subjects.length === 0 ? (
                <option value="">No subjects found</option>
              ) : (
                subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))
              )}
            </select>
            {activeSubject && (
              <span
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: activeSubject.color }}
              />
            )}
          </div>
        </div>

        {/* 2. Optional Task Link */}
        <div className="space-y-1">
          <label className="text-xs font-medium text-slate-300 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <CheckSquare className="h-3.5 w-3.5 text-indigo-400" />
              Link to Task (Optional)
            </span>
            {selectedTaskId && !disabled && (
              <button
                type="button"
                onClick={() => onSelectTask(null)}
                className="text-[10px] text-slate-400 hover:text-rose-400 flex items-center gap-0.5 cursor-pointer"
              >
                <X className="h-2.5 w-2.5" /> Clear
              </button>
            )}
          </label>
          <select
            value={selectedTaskId || ''}
            onChange={(e) => handleTaskChange(e.target.value)}
            disabled={disabled}
            className="w-full appearance-none rounded-xl border border-slate-700 bg-slate-800/90 py-2 px-3 text-xs font-medium text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-60 cursor-pointer"
          >
            <option value="">No task linked</option>
            {availableTasks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title} {t.priority ? `[${t.priority.toUpperCase()}]` : ''}
              </option>
            ))}
          </select>
        </div>

        {/* 3. Optional Scheduled Study Block Link */}
        <div className="space-y-1">
          <label className="text-xs font-medium text-slate-300 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-indigo-400" />
              Calendar Block (Optional)
            </span>
            {selectedStudyBlockId && !disabled && (
              <button
                type="button"
                onClick={() => onSelectStudyBlock(null)}
                className="text-[10px] text-slate-400 hover:text-rose-400 flex items-center gap-0.5 cursor-pointer"
              >
                <X className="h-2.5 w-2.5" /> Clear
              </button>
            )}
          </label>
          <select
            value={selectedStudyBlockId || ''}
            onChange={(e) => handleStudyBlockChange(e.target.value)}
            disabled={disabled}
            className="w-full appearance-none rounded-xl border border-slate-700 bg-slate-800/90 py-2 px-3 text-xs font-medium text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-60 cursor-pointer"
          >
            <option value="">No block linked</option>
            {todayBlocks.map((b) => (
              <option key={b.id} value={b.id}>
                {formatBlockTime(b)}: {b.subject?.name || 'Study Block'}{' '}
                {b.task?.title ? `(${b.task.title})` : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Linked context summary pill */}
      {(activeSubject || activeTask || activeBlock) && (
        <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-slate-400">
          <span>Current Target:</span>
          {activeSubject && (
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2 py-0.5 font-medium text-slate-200">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: activeSubject.color }}
              />
              {activeSubject.name}
            </span>
          )}
          {activeTask && (
            <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 font-medium text-indigo-300">
              <CheckSquare className="h-3 w-3" />
              {activeTask.title}
            </span>
          )}
          {activeBlock && (
            <span className="inline-flex items-center gap-1 rounded-md bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 font-medium text-cyan-300">
              <Calendar className="h-3 w-3" />
              {formatBlockTime(activeBlock)}
            </span>
          )}
        </div>
      )}
    </div>
  )
}
