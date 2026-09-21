import React, { useState, useMemo } from 'react'
import { Plus, Search, FileText, CheckSquare, Sparkles } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/common/Button'
import { useSubjectsQuery } from '@/features/subjects/api/useSubjects'
import { useTasksQuery } from '@/features/tasks/api/useTasks'
import {
  useNotesQuery,
  useCreateNoteMutation,
  useUpdateNoteMutation,
  useDeleteNoteMutation,
} from '../api/useNotes'
import { NoteCard } from '../components/NoteCard'
import { NoteModal } from '../components/NoteModal'
import type { NoteWithDetails, NoteFormData } from '../types'

export const NotesPage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>('all')
  const [onlyWithTasks, setOnlyWithTasks] = useState(false)

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingNote, setEditingNote] = useState<NoteWithDetails | null>(null)

  // Data Queries
  const { data: notes = [], isLoading: notesLoading } = useNotesQuery()
  const { data: subjects = [] } = useSubjectsQuery()
  const { data: tasks = [] } = useTasksQuery()

  // Mutations
  const createMutation = useCreateNoteMutation()
  const updateMutation = useUpdateNoteMutation()
  const deleteMutation = useDeleteNoteMutation()

  // Filter notes based on search and subject
  const filteredNotes = useMemo(() => {
    return notes.filter((n) => {
      // 1. Search filter
      const matchesSearch =
        !searchQuery.trim() ||
        n.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (n.subject?.name && n.subject.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (n.task?.title && n.task.title.toLowerCase().includes(searchQuery.toLowerCase()))

      // 2. Subject filter
      const matchesSubject =
        selectedSubjectFilter === 'all' ||
        (selectedSubjectFilter === 'general'
          ? !n.subject_id
          : n.subject_id === selectedSubjectFilter)

      // 3. Task filter
      const matchesTaskOnly = !onlyWithTasks || !!n.task_id

      return matchesSearch && matchesSubject && matchesTaskOnly
    })
  }, [notes, searchQuery, selectedSubjectFilter, onlyWithTasks])

  const handleCreateOrUpdate = async (formData: NoteFormData) => {
    if (editingNote) {
      await updateMutation.mutateAsync({
        id: editingNote.id,
        data: formData,
      })
    } else {
      await createMutation.mutateAsync(formData)
    }
  }

  const handleDelete = async (id: string) => {
    if (window.confirm('Delete this study note?')) {
      await deleteMutation.mutateAsync(id)
    }
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageHeader
          title="Study Notes"
          description="Markdown-powered notes and lecture summaries attached to your courses and assignments."
        />

        <Button
          variant="primary"
          icon={<Plus className="h-4 w-4" />}
          onClick={() => {
            setEditingNote(null)
            setIsModalOpen(true)
          }}
        >
          New Note
        </Button>
      </div>

      {/* Control Bar: Search & Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-3.5 backdrop-blur-sm">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notes by keyword, course, or task..."
            className="w-full rounded-xl border border-slate-700 bg-slate-800/80 py-2 pl-9 pr-4 text-xs text-white placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Subject Filter Dropdown */}
          <select
            value={selectedSubjectFilter}
            onChange={(e) => setSelectedSubjectFilter(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none cursor-pointer"
          >
            <option value="all">All Subjects ({notes.length})</option>
            <option value="general">General (No subject)</option>
            {subjects.map((sub) => {
              const count = notes.filter((n) => n.subject_id === sub.id).length
              return (
                <option key={sub.id} value={sub.id}>
                  {sub.name} ({count})
                </option>
              )
            })}
          </select>

          {/* Linked Task Toggle */}
          <button
            type="button"
            onClick={() => setOnlyWithTasks(!onlyWithTasks)}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
              onlyWithTasks
                ? 'border-indigo-500/30 bg-indigo-500/15 text-indigo-300'
                : 'border-slate-700 bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <CheckSquare className="h-3.5 w-3.5" />
            <span>Tasks Only</span>
          </button>
        </div>
      </div>

      {/* Notes Grid */}
      {notesLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-48 rounded-2xl bg-slate-900/60 border border-slate-800" />
          ))}
        </div>
      ) : filteredNotes.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center px-4 rounded-2xl border border-dashed border-slate-800 bg-slate-950/30">
          <FileText className="h-10 w-10 text-slate-600 mb-3" />
          <h3 className="text-base font-semibold text-slate-200">No study notes found</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm">
            {searchQuery || selectedSubjectFilter !== 'all' || onlyWithTasks
              ? 'Try changing your search keywords or clearing active filters.'
              : 'Write down key concepts, lecture notes, or code snippets with markdown formatting.'}
          </p>
          <Button
            variant="primary"
            size="sm"
            icon={<Sparkles className="h-3.5 w-3.5" />}
            onClick={() => {
              setEditingNote(null)
              setIsModalOpen(true)
            }}
            className="mt-4"
          >
            Create Your First Note
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
          {filteredNotes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              onEdit={(n) => {
                setEditingNote(n)
                setIsModalOpen(true)
              }}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {/* Create / Edit Note Modal */}
      <NoteModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setEditingNote(null)
        }}
        onSubmit={handleCreateOrUpdate}
        initialData={editingNote}
        subjects={subjects}
        tasks={tasks}
      />
    </div>
  )
}
