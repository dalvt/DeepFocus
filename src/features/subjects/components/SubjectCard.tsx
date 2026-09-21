import React, { useState } from 'react'
import { BookOpen, User, Award, CheckSquare, Edit2, Trash2, Loader2 } from 'lucide-react'
import { Card } from '@/components/common/Card'
import { Badge } from '@/components/common/Badge'
import type { SubjectWithStats } from '../types'

interface SubjectCardProps {
  subject: SubjectWithStats
  onEdit: (subject: SubjectWithStats) => void
  onDelete: (id: string) => Promise<unknown>
}

export const SubjectCard: React.FC<SubjectCardProps> = ({ subject, onEdit, onDelete }) => {
  const [isDeleting, setIsDeleting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const handleDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true)
      return
    }

    try {
      setIsDeleting(true)
      await onDelete(subject.id)
    } catch (err) {
      console.error('Failed to delete subject:', err)
      setIsDeleting(false)
      setConfirmDelete(false)
    }
  }

  return (
    <Card className="relative overflow-hidden group flex flex-col justify-between border-slate-800 bg-slate-900/60 p-5 hover:border-slate-700 transition">
      {/* Top Color Indicator Bar */}
      <div
        className="absolute top-0 left-0 right-0 h-1.5 transition-opacity"
        style={{ backgroundColor: subject.color }}
      />

      <div>
        {/* Header: Title & Actions */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-md shadow-black/40"
              style={{ backgroundColor: `${subject.color}25`, color: subject.color }}
            >
              <BookOpen className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-bold text-slate-100 text-base group-hover:text-indigo-300 transition">
                {subject.name}
              </h3>
              {subject.professor && (
                <p className="flex items-center gap-1.5 text-xs text-slate-400 mt-0.5">
                  <User className="h-3 w-3 text-slate-500" />
                  {subject.professor}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => onEdit(subject)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition"
              title="Edit Subject"
            >
              <Edit2 className="h-4 w-4" />
            </button>
            <button
              onClick={handleDelete}
              disabled={isDeleting}
              className={`rounded-lg p-1.5 transition ${
                confirmDelete
                  ? 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/40'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-rose-400'
              }`}
              title={confirmDelete ? 'Click again to confirm delete' : 'Delete Subject'}
            >
              {isDeleting ? (
                <Loader2 className="h-4 w-4 animate-spin text-rose-400" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Footer Info: Credits & Tasks */}
      <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <Badge variant="slate" size="sm" className="flex items-center gap-1">
            <Award className="h-3 w-3 text-amber-400" />
            {subject.credits} {subject.credits === 1 ? 'Credit' : 'Credits'}
          </Badge>
          <span className="flex items-center gap-1 text-slate-400">
            <CheckSquare className="h-3.5 w-3.5 text-slate-500" />
            {subject.activeTasksCount || 0} active
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: subject.color }} />
          <span className="text-[11px] font-medium text-slate-400">Tagged</span>
        </div>
      </div>
    </Card>
  )
}
