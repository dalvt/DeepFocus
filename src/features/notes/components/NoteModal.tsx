import React, { useState } from 'react'
import {
  X,
  FileText,
  BookOpen,
  CheckSquare,
  Bold,
  Italic,
  List,
  CheckSquare as CheckListIcon,
  Code,
  Eye,
  Edit3,
} from 'lucide-react'
import { Button } from '@/components/common/Button'
import type { SubjectWithStats } from '@/features/subjects/types'
import type { TaskWithSubject } from '@/features/tasks/types'
import type { NoteWithDetails, NoteFormData } from '../types'
import { MarkdownRenderer } from './MarkdownRenderer'

interface NoteModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: NoteFormData) => Promise<void>
  initialData?: NoteWithDetails | null
  subjects: SubjectWithStats[]
  tasks: TaskWithSubject[]
  defaultSubjectId?: string
  defaultTaskId?: string
}

export const NoteModal: React.FC<NoteModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  subjects,
  tasks,
  defaultSubjectId,
  defaultTaskId,
}) => {
  const [subjectId, setSubjectId] = useState<string>(
    initialData?.subject_id || defaultSubjectId || '',
  )
  const [taskId, setTaskId] = useState<string>(initialData?.task_id || defaultTaskId || '')
  const [content, setContent] = useState<string>(initialData?.content || '')
  const [activeTab, setActiveTab] = useState<'write' | 'preview'>('write')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!isOpen) return null

  // Available tasks filtered by selected subject
  const availableTasks = tasks.filter(
    (t) => !subjectId || !t.subject_id || t.subject_id === subjectId,
  )

  const insertMarkdown = (prefix: string, suffix: string = '') => {
    const textarea = document.getElementById('note-content-area') as HTMLTextAreaElement
    if (!textarea) return

    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const selected = content.slice(start, end)
    const replacement = `${prefix}${selected || 'text'}${suffix}`

    const newContent = content.slice(0, start) + replacement + content.slice(end)
    setContent(newContent)

    setTimeout(() => {
      textarea.focus()
      textarea.setSelectionRange(
        start + prefix.length,
        start + prefix.length + (selected.length || 4),
      )
    }, 50)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!content.trim()) {
      setError('Please enter some content for your note.')
      return
    }

    try {
      setIsSubmitting(true)
      setError(null)
      await onSubmit({
        subject_id: subjectId || null,
        task_id: taskId || null,
        content: content.trim(),
      })
      onClose()
    } catch (err) {
      console.error(err)
      setError('Failed to save note.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 p-5 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400 border border-indigo-500/20">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                {initialData ? 'Edit Study Note' : 'Create Study Note'}
              </h2>
              <p className="text-xs text-slate-400">
                Markdown-formatted notes attachable to courses and tasks
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}

          {/* Context Linking Selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Subject Selector */}
            <div>
              <label className="text-xs font-medium text-slate-300 mb-1 flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5 text-indigo-400" />
                Course / Subject (Optional)
              </label>
              <select
                value={subjectId}
                onChange={(e) => {
                  setSubjectId(e.target.value)
                  // If task doesn't belong to newly selected subject, reset task
                  if (e.target.value && taskId) {
                    const task = tasks.find((t) => t.id === taskId)
                    if (task && task.subject_id && task.subject_id !== e.target.value) {
                      setTaskId('')
                    }
                  }
                }}
                className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none cursor-pointer"
              >
                <option value="">No subject (Standalone note)</option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Task Selector */}
            <div>
              <label className="text-xs font-medium text-slate-300 mb-1 flex items-center gap-1.5">
                <CheckSquare className="h-3.5 w-3.5 text-indigo-400" />
                Linked Task (Optional)
              </label>
              <select
                value={taskId}
                onChange={(e) => {
                  setTaskId(e.target.value)
                  const t = tasks.find((x) => x.id === e.target.value)
                  if (t?.subject_id) setSubjectId(t.subject_id)
                }}
                className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none cursor-pointer"
              >
                <option value="">No task linked</option>
                {availableTasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Editor Header: Tabs + Formatting Toolbar */}
          <div className="rounded-xl border border-slate-700 bg-slate-950/60 p-2 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
              {/* Write vs Preview Tabs */}
              <div className="flex items-center gap-1 bg-slate-900 rounded-lg p-0.5 border border-slate-800">
                <button
                  type="button"
                  onClick={() => setActiveTab('write')}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                    activeTab === 'write'
                      ? 'bg-indigo-600 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Edit3 className="h-3 w-3" />
                  Write
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('preview')}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                    activeTab === 'preview'
                      ? 'bg-indigo-600 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Eye className="h-3 w-3" />
                  Preview
                </button>
              </div>

              {/* Formatting buttons (active in Write mode) */}
              {activeTab === 'write' && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => insertMarkdown('**', '**')}
                    className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
                    title="Bold"
                  >
                    <Bold className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertMarkdown('*', '*')}
                    className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
                    title="Italic"
                  >
                    <Italic className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertMarkdown('## ')}
                    className="rounded px-1.5 py-0.5 text-xs font-bold text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
                    title="Heading"
                  >
                    H2
                  </button>
                  <button
                    type="button"
                    onClick={() => insertMarkdown('- ')}
                    className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
                    title="Bullet List"
                  >
                    <List className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertMarkdown('- [ ] ')}
                    className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
                    title="Task Checkbox"
                  >
                    <CheckListIcon className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertMarkdown('```\n', '\n```')}
                    className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
                    title="Code Block"
                  >
                    <Code className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Editor Content Area */}
            {activeTab === 'write' ? (
              <textarea
                id="note-content-area"
                rows={10}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write your study notes in Markdown... (e.g. # Summary, - Key concept, - [ ] Study chapter 3)"
                className="w-full bg-transparent p-2 text-xs font-mono text-white placeholder:text-slate-500 focus:outline-none resize-y"
              />
            ) : (
              <div className="min-h-[200px] p-3 rounded-lg bg-slate-900/60 max-h-[350px] overflow-y-auto">
                <MarkdownRenderer content={content} />
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-800">
            <span className="text-[11px] text-slate-500 font-mono">
              {content.length} characters • {content.trim().split(/\s+/).filter(Boolean).length}{' '}
              words
            </span>

            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" disabled={isSubmitting}>
                {isSubmitting ? 'Saving...' : initialData ? 'Update Note' : 'Save Note'}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
