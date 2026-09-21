import React, { useState } from 'react'
import {
  X,
  Loader2,
  Trash2,
  Sparkles,
  BookOpen,
  HelpCircle,
  FileText,
  CheckCircle2,
} from 'lucide-react'
import { Button } from '@/components/common/Button'
import { useSubjectsQuery } from '@/features/subjects'
import { useTasksQuery } from '@/features/tasks'
import type { ReviewItemWithSubject, ReviewItemFormData, ReviewItemType } from '../types'

interface ReviewItemModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: ReviewItemFormData) => Promise<unknown>
  onDelete?: (id: string) => Promise<unknown>
  initialData?: ReviewItemWithSubject | null
  isSubmitting?: boolean
}

const ReviewItemModalContent: React.FC<{
  initialData?: ReviewItemWithSubject | null
  onClose: () => void
  onSubmit: (data: ReviewItemFormData) => Promise<unknown>
  onDelete?: (id: string) => Promise<unknown>
  isSubmitting: boolean
}> = ({ initialData, onClose, onSubmit, onDelete, isSubmitting }) => {
  const { data: subjects = [] } = useSubjectsQuery()
  const { data: tasks = [] } = useTasksQuery()

  const [type, setType] = useState<ReviewItemType>(initialData?.type || 'flashcard')
  const [title, setTitle] = useState(initialData?.title || '')
  const [content, setContent] = useState(initialData?.content || '')
  const [subjectId, setSubjectId] = useState<string>(initialData?.subject_id || '')
  const [taskId, setTaskId] = useState<string>(initialData?.task_id || '')
  const [error, setError] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  // Filter tasks to only those belonging to the selected subject (or all if none)
  const filteredTasks = subjectId
    ? tasks.filter((t) => t.subject_id === subjectId)
    : tasks

  const handleSubjectChange = (newSubjectId: string) => {
    setSubjectId(newSubjectId)
    if (newSubjectId && taskId) {
      const task = tasks.find((t) => t.id === taskId)
      if (task && task.subject_id && task.subject_id !== newSubjectId) {
        setTaskId('')
      }
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      setError(
        type === 'flashcard'
          ? 'Please provide a flashcard question.'
          : 'Please provide a topic title.',
      )
      return
    }

    try {
      setError(null)
      await onSubmit({
        type,
        title: title.trim(),
        content: content.trim(),
        subject_id: subjectId || null,
        task_id: taskId || null,
      })
      onClose()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save review item'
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
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete review item'
      setError(msg)
      setIsDeleting(false)
      setConfirmDelete(false)
    }
  }

  return (
    <div className="relative w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900/95 p-6 shadow-2xl backdrop-blur-xl animate-in fade-in zoom-in-95 duration-200">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-100">
              {initialData ? 'Edit Review Item' : 'New Review Item'}
            </h3>
            <p className="text-xs text-slate-400">
              SM-2 Spaced repetition for persistent concept retention
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {error && (
        <div className="mt-4 rounded-xl bg-rose-500/10 border border-rose-500/20 p-3 text-xs font-medium text-rose-400">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        {/* Review Mode Toggle (Flashcard vs Topic) */}
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            Review Mode
          </label>
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-950/80 border border-slate-800">
            <button
              type="button"
              onClick={() => setType('flashcard')}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-medium transition ${
                type === 'flashcard'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30 font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <HelpCircle className="h-3.5 w-3.5" />
              Flashcard (Q&A)
            </button>
            <button
              type="button"
              onClick={() => setType('topic')}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-medium transition ${
                type === 'topic'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30 font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              Topic to Recall
            </button>
          </div>
        </div>

        {/* Front / Question or Topic Title */}
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            {type === 'flashcard' ? 'Question / Prompt (Front)' : 'Topic / Concept Title'} *
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              type === 'flashcard'
                ? 'e.g., What is the time complexity of QuickSort average vs worst-case?'
                : 'e.g., Photosynthesis: Light-dependent vs Dark reactions'
            }
            className="w-full rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            required
            autoFocus
          />
        </div>

        {/* Back / Answer or Concept Summary */}
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            {type === 'flashcard'
              ? 'Answer / Explanation (Back)'
              : 'Key Points / Summary (Revealed on recall)'}
          </label>
          <textarea
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={
              type === 'flashcard'
                ? 'e.g., Average: O(n log n). Worst case: O(n^2) when pivot is already sorted.'
                : 'e.g., Key steps, formulas, definitions, or mnemonic to test yourself against.'
            }
            className="w-full rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        {/* Subject & Task Linking */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Subject Dropdown */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5 flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5 text-slate-400" />
              Link to Subject
            </label>
            <select
              value={subjectId}
              onChange={(e) => handleSubjectChange(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="">General / No Subject</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          {/* Task Dropdown */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5 flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-slate-400" />
              Link to Task (Optional)
            </label>
            <select
              value={taskId}
              onChange={(e) => setTaskId(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="">None</option>
              {filteredTasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Footer actions */}
        <div className="mt-6 flex items-center justify-between pt-4 border-t border-slate-800/80">
          <div>
            {initialData && onDelete && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleDelete}
                disabled={isDeleting || isSubmitting}
                className={
                  confirmDelete
                    ? 'text-rose-400 bg-rose-500/10 hover:bg-rose-500/20'
                    : 'text-slate-400 hover:text-rose-400'
                }
                icon={
                  isDeleting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )
                }
              >
                {confirmDelete ? 'Confirm Delete?' : 'Delete'}
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={isSubmitting || isDeleting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isSubmitting || isDeleting}
              icon={isSubmitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : undefined}
            >
              {initialData ? 'Save Changes' : 'Create Item'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  )
}

export const ReviewItemModal: React.FC<ReviewItemModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  onDelete,
  initialData,
  isSubmitting = false,
}) => {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <ReviewItemModalContent
        key={initialData?.id || 'new'}
        initialData={initialData}
        onClose={onClose}
        onSubmit={onSubmit}
        onDelete={onDelete}
        isSubmitting={isSubmitting}
      />
    </div>
  )
}
