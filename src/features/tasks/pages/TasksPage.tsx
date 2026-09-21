import React, { useState, useMemo } from 'react'
import { Plus, Search, AlertCircle, X, ListTodo, PlayCircle, CheckCircle2 } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/common/Button'
import { Card } from '@/components/common/Card'
import { Badge } from '@/components/common/Badge'
import { TaskCard } from '../components/TaskCard'
import { TaskModal } from '../components/TaskModal'
import {
  useTasksQuery,
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useToggleTaskStatusMutation,
  useDeleteTaskMutation,
} from '../api/useTasks'
import { useSubjectsQuery } from '@/features/subjects'
import type { TaskWithSubject, TaskFormData, TaskStatus, TaskType } from '../types'

export const TasksPage: React.FC = () => {
  const { data: tasks = [], isLoading, error } = useTasksQuery()
  const { data: subjects = [] } = useSubjectsQuery()

  const createTaskMutation = useCreateTaskMutation()
  const updateTaskMutation = useUpdateTaskMutation()
  const toggleStatusMutation = useToggleTaskStatusMutation()
  const deleteTaskMutation = useDeleteTaskMutation()

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<TaskWithSubject | null>(null)
  const [defaultStatusForNew, setDefaultStatusForNew] = useState<TaskStatus>('pending')

  // Filters state
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('all')
  const [selectedType, setSelectedType] = useState<TaskType | 'all'>('all')

  const handleOpenCreate = (status: TaskStatus = 'pending') => {
    setEditingTask(null)
    setDefaultStatusForNew(status)
    setIsModalOpen(true)
  }

  const handleOpenEdit = (task: TaskWithSubject) => {
    setEditingTask(task)
    setIsModalOpen(true)
  }

  const handleModalSubmit = async (formData: TaskFormData) => {
    if (editingTask) {
      await updateTaskMutation.mutateAsync({ id: editingTask.id, data: formData })
    } else {
      await createTaskMutation.mutateAsync(formData)
    }
  }

  const handleToggleStatus = (id: string, newStatus: TaskStatus) => {
    toggleStatusMutation.mutate({ id, status: newStatus })
  }

  const handleDeleteTask = async (id: string) => {
    await deleteTaskMutation.mutateAsync(id)
  }

  // Filter logic
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      // 1. Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const matchesTitle = task.title.toLowerCase().includes(q)
        const matchesDesc = task.description?.toLowerCase().includes(q)
        const matchesSubject = task.subject?.name.toLowerCase().includes(q)
        if (!matchesTitle && !matchesDesc && !matchesSubject) return false
      }

      // 2. Subject filter
      if (selectedSubjectId !== 'all') {
        if (selectedSubjectId === 'uncategorized') {
          if (task.subject_id !== null) return false
        } else if (task.subject_id !== selectedSubjectId) {
          return false
        }
      }

      // 3. Type filter
      if (selectedType !== 'all' && task.type !== selectedType) {
        return false
      }

      return true
    })
  }, [tasks, searchQuery, selectedSubjectId, selectedType])

  // Group filtered tasks by status
  const pendingTasks = filteredTasks.filter((t) => t.status === 'pending')
  const inProgressTasks = filteredTasks.filter((t) => t.status === 'in_progress')
  const doneTasks = filteredTasks.filter((t) => t.status === 'done')

  const hasActiveFilters =
    searchQuery.trim() !== '' || selectedSubjectId !== 'all' || selectedType !== 'all'

  const clearFilters = () => {
    setSearchQuery('')
    setSelectedSubjectId('all')
    setSelectedType('all')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tasks & Assignments"
        description="Track academic assignments, upcoming exams, and prioritize your study workload."
        action={
          <Button
            variant="primary"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => handleOpenCreate('pending')}
          >
            New Task
          </Button>
        }
      />

      {/* Filter & Controls Toolbar */}
      <Card className="p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search bar */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks, descriptions, or subjects..."
              className="w-full rounded-xl border border-slate-700/80 bg-slate-950/80 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Subject Filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-slate-400">Subject:</span>
              <select
                value={selectedSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
              >
                <option value="all">All Subjects</option>
                <option value="uncategorized">General (Uncategorized)</option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Type Filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-slate-400">Type:</span>
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value as TaskType | 'all')}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none capitalize"
              >
                <option value="all">All Types</option>
                <option value="task">Tasks</option>
                <option value="exam">Exams</option>
                <option value="deadline">Deadlines</option>
              </select>
            </div>

            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
              >
                <X className="h-3 w-3" /> Clear
              </button>
            )}
          </div>
        </div>
      </Card>

      {error && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
          <AlertCircle className="h-5 w-5 text-rose-400" />
          <span>Error loading tasks: {(error as Error).message}</span>
        </div>
      )}

      {/* Loading Skeleton */}
      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[1, 2, 3].map((col) => (
            <div key={col} className="space-y-3">
              <div className="h-8 rounded-xl bg-slate-900/60 animate-pulse" />
              <div className="h-24 rounded-2xl bg-slate-900/40 animate-pulse" />
              <div className="h-24 rounded-2xl bg-slate-900/40 animate-pulse" />
            </div>
          ))}
        </div>
      )}

      {/* Grouped Status Sections (3 Columns: To Do, In Progress, Done) */}
      {!isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
          {/* Column 1: Pending / To Do */}
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-xl bg-slate-900/80 px-3.5 py-2.5 border border-slate-800">
              <div className="flex items-center gap-2">
                <ListTodo className="h-4 w-4 text-indigo-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  To Do / Pending
                </h3>
              </div>
              <Badge variant="indigo" size="sm">
                {pendingTasks.length}
              </Badge>
            </div>

            <div className="space-y-2.5">
              {pendingTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onEdit={handleOpenEdit}
                  onToggleStatus={handleToggleStatus}
                />
              ))}

              {pendingTasks.length === 0 && (
                <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center">
                  <p className="text-xs text-slate-500">No pending tasks</p>
                </div>
              )}

              <button
                onClick={() => handleOpenCreate('pending')}
                className="w-full py-2 flex items-center justify-center gap-1.5 text-xs text-slate-400 hover:text-indigo-300 rounded-xl border border-dashed border-slate-800 hover:border-slate-700 hover:bg-slate-900/40 transition cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Add Task
              </button>
            </div>
          </div>

          {/* Column 2: In Progress */}
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-xl bg-slate-900/80 px-3.5 py-2.5 border border-slate-800">
              <div className="flex items-center gap-2">
                <PlayCircle className="h-4 w-4 text-amber-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  In Progress
                </h3>
              </div>
              <Badge variant="amber" size="sm">
                {inProgressTasks.length}
              </Badge>
            </div>

            <div className="space-y-2.5">
              {inProgressTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onEdit={handleOpenEdit}
                  onToggleStatus={handleToggleStatus}
                />
              ))}

              {inProgressTasks.length === 0 && (
                <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center">
                  <p className="text-xs text-slate-500">No active tasks in progress</p>
                </div>
              )}

              <button
                onClick={() => handleOpenCreate('in_progress')}
                className="w-full py-2 flex items-center justify-center gap-1.5 text-xs text-slate-400 hover:text-amber-300 rounded-xl border border-dashed border-slate-800 hover:border-slate-700 hover:bg-slate-900/40 transition cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Add In-Progress Task
              </button>
            </div>
          </div>

          {/* Column 3: Completed / Done */}
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-xl bg-slate-900/80 px-3.5 py-2.5 border border-slate-800">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  Completed
                </h3>
              </div>
              <Badge variant="emerald" size="sm">
                {doneTasks.length}
              </Badge>
            </div>

            <div className="space-y-2.5">
              {doneTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onEdit={handleOpenEdit}
                  onToggleStatus={handleToggleStatus}
                />
              ))}

              {doneTasks.length === 0 && (
                <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center">
                  <p className="text-xs text-slate-500">No completed tasks yet</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Task Modal (Create & Detail Edit) */}
      <TaskModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleModalSubmit}
        onDelete={handleDeleteTask}
        initialData={editingTask}
        defaultStatus={defaultStatusForNew}
        isSubmitting={createTaskMutation.isPending || updateTaskMutation.isPending}
      />
    </div>
  )
}
