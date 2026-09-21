import React, { useState } from 'react'
import { Plus, BookOpen, Search, LayoutGrid, List, Award, AlertCircle } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/common/Button'
import { Card } from '@/components/common/Card'
import { SubjectCard } from '../components/SubjectCard'
import { SubjectModal } from '../components/SubjectModal'
import {
  useSubjectsQuery,
  useCreateSubjectMutation,
  useUpdateSubjectMutation,
  useDeleteSubjectMutation,
} from '../api/useSubjects'
import type { SubjectWithStats, SubjectFormData } from '../types'

export const SubjectsPage: React.FC = () => {
  const { data: subjects = [], isLoading, error } = useSubjectsQuery()
  const createMutation = useCreateSubjectMutation()
  const updateMutation = useUpdateSubjectMutation()
  const deleteMutation = useDeleteSubjectMutation()

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingSubject, setEditingSubject] = useState<SubjectWithStats | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

  const handleOpenCreate = () => {
    setEditingSubject(null)
    setIsModalOpen(true)
  }

  const handleOpenEdit = (subject: SubjectWithStats) => {
    setEditingSubject(subject)
    setIsModalOpen(true)
  }

  const handleModalSubmit = async (formData: SubjectFormData) => {
    if (editingSubject) {
      await updateMutation.mutateAsync({ id: editingSubject.id, data: formData })
    } else {
      await createMutation.mutateAsync(formData)
    }
  }

  const handleDelete = async (id: string) => {
    await deleteMutation.mutateAsync(id)
  }

  const filteredSubjects = subjects.filter((s) => {
    const q = searchQuery.toLowerCase()
    return (
      s.name.toLowerCase().includes(q) || (s.professor && s.professor.toLowerCase().includes(q))
    )
  })

  const totalCredits = subjects.reduce((acc, curr) => acc + (curr.credits || 0), 0)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subjects & Courses"
        description="Organize your academic curriculum, assign color themes, and track course credits."
        action={
          <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={handleOpenCreate}>
            New Subject
          </Button>
        }
      />

      {/* Overview Stat Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
        <div className="flex items-center gap-6 text-sm">
          <div>
            <span className="text-slate-400 text-xs">Total Subjects:</span>
            <span className="ml-2 font-bold text-white">{subjects.length}</span>
          </div>
          <div>
            <span className="text-slate-400 text-xs">Total Credits:</span>
            <span className="ml-2 font-bold text-indigo-400 flex-inline items-center gap-1">
              <Award className="inline h-3.5 w-3.5 mb-0.5" />
              {totalCredits}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          {/* Search bar */}
          <div className="relative flex-1 sm:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search subjects or professors..."
              className="w-full rounded-xl border border-slate-700/80 bg-slate-950/80 py-1.5 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {/* View mode toggle */}
          <div className="flex items-center rounded-xl border border-slate-800 bg-slate-950 p-1">
            <button
              onClick={() => setViewMode('grid')}
              className={`rounded-lg p-1.5 text-xs transition cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Grid View"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`rounded-lg p-1.5 text-xs transition cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="List View"
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
          <AlertCircle className="h-5 w-5 text-rose-400" />
          <span>Error loading subjects: {(error as Error).message}</span>
        </div>
      )}

      {/* Loading Skeleton */}
      {isLoading && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-40 rounded-2xl bg-slate-900/40 animate-pulse" />
          ))}
        </div>
      )}

      {/* Subject Cards View */}
      {!isLoading && filteredSubjects.length > 0 && (
        <div
          className={
            viewMode === 'grid'
              ? 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'
              : 'space-y-3'
          }
        >
          {filteredSubjects.map((subject) => (
            <SubjectCard
              key={subject.id}
              subject={subject}
              onEdit={handleOpenEdit}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {/* Zero State */}
      {!isLoading && filteredSubjects.length === 0 && (
        <Card className="flex flex-col items-center justify-center py-16 text-center border-dashed border-slate-800">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 mb-3">
            <BookOpen className="h-7 w-7" />
          </div>
          <h3 className="text-base font-semibold text-slate-100">
            {searchQuery ? 'No matching subjects found' : 'No subjects created yet'}
          </h3>
          <p className="mt-1 max-w-sm text-xs text-slate-400">
            {searchQuery
              ? 'Try modifying your search keywords or clear filters.'
              : 'Create your subjects to organize your study schedule, track course credits, and tag assignments.'}
          </p>
          {!searchQuery && (
            <Button
              variant="primary"
              size="sm"
              className="mt-5"
              icon={<Plus className="h-4 w-4" />}
              onClick={handleOpenCreate}
            >
              Add First Subject
            </Button>
          )}
        </Card>
      )}

      {/* Create / Edit Modal */}
      <SubjectModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleModalSubmit}
        initialData={editingSubject}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
      />
    </div>
  )
}
