import React, { useState } from 'react'
import { X, Target, Sparkles } from 'lucide-react'
import { Button } from '@/components/common/Button'
import type { Subject } from '@/types/database.types'
import { useUpsertGoalMutation, getWeekStart, toDateKey } from '../api/useMetricsData'

interface GoalModalProps {
  isOpen: boolean
  onClose: () => void
  subjects: Subject[]
  currentGoals: Array<{
    subjectId: string | null
    goalMinutes: number
  }>
}

export const GoalModal: React.FC<GoalModalProps> = ({
  isOpen,
  onClose,
  subjects,
  currentGoals,
}) => {
  const upsertGoalMutation = useUpsertGoalMutation()

  // Initialize targets
  const weekStart = getWeekStart()
  const weekStartKey = toDateKey(weekStart)

  const overallCurrent = currentGoals.find((g) => g.subjectId === null)?.goalMinutes || 600

  const [overallHours, setOverallHours] = useState<number>(Math.round(overallCurrent / 60))
  const [subjectHours, setSubjectHours] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {}
    subjects.forEach((sub) => {
      const g = currentGoals.find((cg) => cg.subjectId === sub.id)
      initial[sub.id] = g ? Math.round(g.goalMinutes / 60) : sub.credits || 3
    })
    return initial
  })

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      // 1. Save overall goal
      await upsertGoalMutation.mutateAsync({
        subject_id: null,
        target_minutes_per_week: Math.max(30, overallHours * 60),
        week_start_date: weekStartKey,
      })

      // 2. Save subject goals
      for (const sub of subjects) {
        const hours = subjectHours[sub.id] ?? (sub.credits || 3)
        await upsertGoalMutation.mutateAsync({
          subject_id: sub.id,
          target_minutes_per_week: Math.max(30, hours * 60),
          week_start_date: weekStartKey,
        })
      }

      onClose()
    } catch (err) {
      console.error('Failed to save study goals:', err)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-6">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Target className="h-5 w-5 text-indigo-400" />
            Set Weekly Study Goals
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Configure target focus hours for the current week ({weekStartKey}).
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Overall Goal */}
          <div className="rounded-xl border border-indigo-500/30 bg-indigo-950/20 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-white block">Overall Weekly Target</span>
                <span className="text-[11px] text-slate-400">Total cumulative study time</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={overallHours}
                  onChange={(e) => setOverallHours(Number(e.target.value))}
                  className="w-20 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-center text-sm font-bold text-white focus:border-indigo-500 focus:outline-none"
                />
                <span className="text-xs text-slate-300 font-medium">hours/wk</span>
              </div>
            </div>
            <div className="text-[11px] text-indigo-300 font-mono">
              = {overallHours * 60} minutes / week
            </div>
          </div>

          {/* Subject-specific goals */}
          <div className="space-y-3">
            <span className="text-xs font-semibold text-slate-300 block">
              Per-Subject Targets (Hours / Week)
            </span>
            <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
              {subjects.map((sub) => (
                <div
                  key={sub.id}
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/50 p-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-3 w-3 rounded-full shrink-0"
                      style={{ backgroundColor: sub.color }}
                    />
                    <span className="text-xs font-medium text-white truncate">{sub.name}</span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      type="number"
                      min="1"
                      max="50"
                      value={subjectHours[sub.id] ?? 3}
                      onChange={(e) =>
                        setSubjectHours({ ...subjectHours, [sub.id]: Number(e.target.value) })
                      }
                      className="w-16 rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-center text-xs font-semibold text-white focus:border-indigo-500 focus:outline-none"
                    />
                    <span className="text-xs text-slate-400">h</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              icon={<Sparkles className="h-4 w-4" />}
              disabled={upsertGoalMutation.isPending}
            >
              {upsertGoalMutation.isPending ? 'Saving...' : 'Save Goals'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
