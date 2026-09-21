import React, { useState } from 'react'
import { X, Loader2, Check } from 'lucide-react'
import { Button } from '@/components/common/Button'
import { SUBJECT_COLOR_PRESETS, type Subject, type SubjectFormData } from '../types'

interface SubjectModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: SubjectFormData) => Promise<unknown>
  initialData?: Subject | null
  isSubmitting?: boolean
}

const SubjectFormContent: React.FC<{
  initialData?: Subject | null
  onClose: () => void
  onSubmit: (data: SubjectFormData) => Promise<unknown>
  isSubmitting: boolean
}> = ({ initialData, onClose, onSubmit, isSubmitting }) => {
  const [name, setName] = useState(initialData?.name || '')
  const [professor, setProfessor] = useState(initialData?.professor || '')
  const [credits, setCredits] = useState(initialData?.credits ?? 3)
  const [color, setColor] = useState(initialData?.color || SUBJECT_COLOR_PRESETS[0].value)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setError('Please enter a course or subject name.')
      return
    }

    try {
      setError(null)
      await onSubmit({
        name: name.trim(),
        professor: professor.trim(),
        credits: Number(credits) || 0,
        color,
      })
      onClose()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save subject'
      setError(msg)
    }
  }

  return (
    <div className="relative w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl shadow-black/80 z-10 animate-in fade-in zoom-in-95 duration-150">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="h-4 w-4 rounded-full" style={{ backgroundColor: color }} />
          <h3 className="text-lg font-bold text-white">
            {initialData ? 'Edit Subject' : 'New Subject'}
          </h3>
        </div>
        <button
          onClick={onClose}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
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
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            Subject / Course Name *
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Operating Systems, Macroeconomics"
            required
            autoFocus
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Professor / Instructor
            </label>
            <input
              type="text"
              value={professor}
              onChange={(e) => setProfessor(e.target.value)}
              placeholder="e.g. Dr. Turing"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Credits</label>
            <input
              type="number"
              min="0"
              max="20"
              value={credits}
              onChange={(e) => setCredits(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-2">Color Tag</label>
          <div className="flex flex-wrap gap-2.5 items-center">
            {SUBJECT_COLOR_PRESETS.map((preset) => {
              const isSelected = color === preset.value
              return (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => setColor(preset.value)}
                  className="relative flex h-8 w-8 items-center justify-center rounded-full transition-transform active:scale-95 cursor-pointer"
                  style={{ backgroundColor: preset.value }}
                  title={preset.label}
                >
                  {isSelected && <Check className="h-4 w-4 text-white stroke-[3]" />}
                </button>
              )
            })}
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="h-8 w-8 rounded-full border-0 bg-transparent cursor-pointer"
              title="Custom color"
            />
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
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
            {isSubmitting ? 'Saving...' : initialData ? 'Save Changes' : 'Create Subject'}
          </Button>
        </div>
      </form>
    </div>
  )
}

export const SubjectModal: React.FC<SubjectModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  isSubmitting = false,
}) => {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <SubjectFormContent
        key={initialData ? initialData.id : 'new-subject'}
        initialData={initialData}
        onClose={onClose}
        onSubmit={onSubmit}
        isSubmitting={isSubmitting}
      />
    </div>
  )
}
