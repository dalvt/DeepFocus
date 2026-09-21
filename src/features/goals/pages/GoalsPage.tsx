import React, { useState } from 'react'
import {
  Target,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Save,
  Calendar,
  AlertCircle,
} from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Card } from '@/components/common/Card'
import { Button } from '@/components/common/Button'
import { useSubjectsQuery } from '@/features/subjects/api/useSubjects'
import { useGoalsQuery, useUpsertGoalMutation } from '../api/useGoals'
import { getWeekStart, toDateKey } from '@/features/metrics/api/useMetricsData'

export const GoalsPage: React.FC = () => {
  // Current active week offset (0 = current week, -1 = last week, +1 = next week)
  const [weekOffset, setWeekOffset] = useState<number>(0)

  // Calculate target week start date
  const baseWeekStart = getWeekStart()
  const currentWeekStart = new Date(baseWeekStart)
  currentWeekStart.setDate(baseWeekStart.getDate() + weekOffset * 7)
  const weekStartKey = toDateKey(currentWeekStart)

  const currentWeekEnd = new Date(currentWeekStart)
  currentWeekEnd.setDate(currentWeekStart.getDate() + 6)

  // Data Queries
  const { data: subjects = [], isLoading: subjectsLoading } = useSubjectsQuery()
  const { data: goals = [], isLoading: goalsLoading } = useGoalsQuery(weekStartKey)
  const upsertMutation = useUpsertGoalMutation()

  // Form State for editing
  const overallGoal = goals.find((g) => g.subject_id === null)
  const defaultOverallMinutes = overallGoal?.target_minutes_per_week ?? 600

  const [overallInputHours, setOverallInputHours] = useState<number | null>(null)
  const [subjectInputHours, setSubjectInputHours] = useState<Record<string, number>>({})
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null)

  const effectiveOverallHours =
    overallInputHours !== null ? overallInputHours : Math.round(defaultOverallMinutes / 60)

  const formatMinutes = (minutes: number) => {
    const h = Math.floor(minutes / 60)
    const m = minutes % 60
    if (h > 0) return `${h}h ${m > 0 ? `${m}m` : ''}`
    return `${m}m`
  }

  const handleSaveOverall = async (hours: number) => {
    try {
      await upsertMutation.mutateAsync({
        subject_id: null,
        target_minutes_per_week: Math.max(30, hours * 60),
        week_start_date: weekStartKey,
      })
      setSaveSuccessMsg('Overall weekly goal updated!')
      setTimeout(() => setSaveSuccessMsg(null), 3000)
    } catch (err) {
      console.error(err)
    }
  }

  const handleSaveSubject = async (subjectId: string, hours: number) => {
    try {
      await upsertMutation.mutateAsync({
        subject_id: subjectId,
        target_minutes_per_week: Math.max(30, hours * 60),
        week_start_date: weekStartKey,
      })
      setSaveSuccessMsg('Course goal saved!')
      setTimeout(() => setSaveSuccessMsg(null), 3000)
    } catch (err) {
      console.error(err)
    }
  }

  const handleSaveAll = async () => {
    try {
      // 1. Save overall
      await upsertMutation.mutateAsync({
        subject_id: null,
        target_minutes_per_week: Math.max(30, effectiveOverallHours * 60),
        week_start_date: weekStartKey,
      })

      // 2. Save subjects
      for (const sub of subjects) {
        const goalObj = goals.find((g) => g.subject_id === sub.id)
        const currentVal =
          subjectInputHours[sub.id] ??
          (goalObj ? Math.round(goalObj.target_minutes_per_week / 60) : sub.credits || 3)

        await upsertMutation.mutateAsync({
          subject_id: sub.id,
          target_minutes_per_week: Math.max(30, currentVal * 60),
          week_start_date: weekStartKey,
        })
      }

      setSaveSuccessMsg('All study goals updated successfully!')
      setTimeout(() => setSaveSuccessMsg(null), 4000)
    } catch (err) {
      console.error(err)
    }
  }

  const overallActual = overallGoal?.actual_minutes || 0
  const overallPercentage =
    effectiveOverallHours > 0 ? Math.round((overallActual / (effectiveOverallHours * 60)) * 100) : 0
  const isOverallMet = overallActual >= effectiveOverallHours * 60

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageHeader
          title="Weekly Study Goals"
          description="Define weekly focus targets across all subjects or per individual course."
        />

        {/* Week Navigator */}
        <div className="flex items-center gap-2 rounded-2xl border border-slate-800 bg-slate-900/80 p-1 backdrop-blur-sm">
          <button
            onClick={() => {
              setWeekOffset((prev) => prev - 1)
              setOverallInputHours(null)
              setSubjectInputHours({})
            }}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
            title="Previous Week"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-2 px-3 text-xs font-semibold text-white">
            <Calendar className="h-3.5 w-3.5 text-indigo-400" />
            <span>
              {currentWeekStart.toLocaleDateString([], { month: 'short', day: 'numeric' })} –{' '}
              {currentWeekEnd.toLocaleDateString([], {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </span>
            {weekOffset === 0 && (
              <span className="rounded-full bg-indigo-500/20 text-indigo-300 px-2 py-0.2 text-[10px] font-bold">
                Current Week
              </span>
            )}
          </div>

          <button
            onClick={() => {
              setWeekOffset((prev) => prev + 1)
              setOverallInputHours(null)
              setSubjectInputHours({})
            }}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
            title="Next Week"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Notification Banner */}
      {saveSuccessMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs font-medium text-emerald-300 animate-in fade-in duration-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{saveSuccessMsg}</span>
        </div>
      )}

      {/* Main Container */}
      <div className="space-y-6">
        {/* 1. Overall Weekly Target Setting Card */}
        <Card className="p-6 border-indigo-500/20 bg-gradient-to-br from-indigo-950/30 via-slate-900/80 to-slate-950 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400 border border-indigo-500/20">
                <Target className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Overall Focus Goal</h3>
                <p className="text-xs text-slate-400">Total cumulative weekly study target</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {isOverallMet && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Target Achieved!
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
            {/* Left: Input & Presets */}
            <div className="space-y-3 lg:col-span-1">
              <label className="text-xs font-semibold text-slate-300 block">
                Target Hours This Week
              </label>

              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  max="120"
                  value={effectiveOverallHours}
                  onChange={(e) => setOverallInputHours(Number(e.target.value))}
                  className="w-24 rounded-xl border border-slate-700 bg-slate-800/90 px-3 py-2 text-center text-lg font-black text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                <span className="text-sm font-semibold text-slate-300">hours/week</span>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => handleSaveOverall(effectiveOverallHours)}
                  disabled={upsertMutation.isPending}
                  className="ml-auto text-xs"
                >
                  Update
                </Button>
              </div>

              {/* Presets */}
              <div className="flex items-center gap-1.5 pt-1">
                <span className="text-[11px] text-slate-500 mr-1">Presets:</span>
                {[5, 10, 15, 20, 25].map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => {
                      setOverallInputHours(h)
                      handleSaveOverall(h)
                    }}
                    className={`rounded-lg px-2 py-1 text-xs font-semibold transition cursor-pointer ${
                      effectiveOverallHours === h
                        ? 'bg-indigo-600 text-white shadow'
                        : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {h}h
                  </button>
                ))}
              </div>
            </div>

            {/* Right: Progress Visualizer */}
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-3 lg:col-span-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Current Week Progress</span>
                <span className="font-mono text-white font-semibold">
                  {formatMinutes(overallActual)} / {effectiveOverallHours}h ({overallPercentage}%)
                </span>
              </div>

              <div className="h-3 w-full rounded-full bg-slate-800/90 overflow-hidden p-0.5">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    isOverallMet
                      ? 'bg-gradient-to-r from-emerald-500 to-emerald-400 shadow-sm shadow-emerald-500/50'
                      : 'bg-gradient-to-r from-indigo-500 to-cyan-400'
                  }`}
                  style={{ width: `${Math.min(100, overallPercentage)}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>
                  {isOverallMet
                    ? `Surpassed target by ${formatMinutes(overallActual - effectiveOverallHours * 60)}!`
                    : `${formatMinutes(Math.max(0, effectiveOverallHours * 60 - overallActual))} remaining to hit target`}
                </span>
                <span className="text-slate-500">Resets Monday at 00:00</span>
              </div>
            </div>
          </div>
        </Card>

        {/* 2. Per-Subject Course Targets */}
        <Card className="p-6 border-slate-800 bg-slate-900/60 backdrop-blur-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <h3 className="text-sm font-semibold text-white">Course-Specific Study Goals</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Allocate focused hours per subject to maintain balanced academic progress
              </p>
            </div>

            <Button
              variant="outline"
              size="sm"
              icon={<Save className="h-3.5 w-3.5" />}
              onClick={handleSaveAll}
              disabled={upsertMutation.isPending || subjects.length === 0}
              className="text-xs"
            >
              Save All Targets
            </Button>
          </div>

          {subjectsLoading || goalsLoading ? (
            <div className="py-12 text-center text-xs text-slate-500 animate-pulse">
              Loading study goals...
            </div>
          ) : subjects.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center px-4 rounded-xl border border-dashed border-slate-800 bg-slate-950/30">
              <AlertCircle className="h-8 w-8 text-slate-600 mb-2" />
              <p className="text-sm font-medium text-slate-300">No subjects found</p>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">
                Create subjects in the Subjects tab first to assign individual course targets!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {subjects.map((sub) => {
                const goalObj = goals.find((g) => g.subject_id === sub.id)
                const currentTargetMinutes =
                  goalObj?.target_minutes_per_week ?? Math.max(60, (sub.credits || 3) * 60)
                const configuredHours =
                  subjectInputHours[sub.id] !== undefined
                    ? subjectInputHours[sub.id]
                    : Math.round(currentTargetMinutes / 60)

                const actualMins = goalObj?.actual_minutes || 0
                const targetMins = configuredHours * 60
                const percent = targetMins > 0 ? Math.round((actualMins / targetMins) * 100) : 0
                const isMet = actualMins >= targetMins

                return (
                  <div
                    key={sub.id}
                    className="rounded-2xl border border-slate-800/80 bg-slate-950/40 p-4 space-y-3.5 hover:border-slate-700/80 transition"
                  >
                    {/* Course Header */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="h-3 w-3 rounded-full shrink-0"
                          style={{ backgroundColor: sub.color }}
                        />
                        <span className="text-sm font-semibold text-white truncate">
                          {sub.name}
                        </span>
                      </div>

                      {isMet ? (
                        <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                          Goal Met!
                        </span>
                      ) : (
                        <span className="text-[11px] font-mono text-slate-400">
                          {sub.credits || 3} credits
                        </span>
                      )}
                    </div>

                    {/* Target Stepper & Presets */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/60 pt-2.5">
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="1"
                          max="40"
                          value={configuredHours}
                          onChange={(e) =>
                            setSubjectInputHours({
                              ...subjectInputHours,
                              [sub.id]: Number(e.target.value),
                            })
                          }
                          className="w-16 rounded-xl border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-center text-xs font-bold text-white focus:border-indigo-500 focus:outline-none"
                        />
                        <span className="text-xs text-slate-400">hrs/wk</span>
                      </div>

                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 5].map((h) => (
                          <button
                            key={h}
                            type="button"
                            onClick={() => {
                              setSubjectInputHours({ ...subjectInputHours, [sub.id]: h })
                              handleSaveSubject(sub.id, h)
                            }}
                            className={`rounded-lg px-2 py-0.5 text-[11px] font-medium transition cursor-pointer ${
                              configuredHours === h
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-800/80 text-slate-400 hover:text-white'
                            }`}
                          >
                            {h}h
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => handleSaveSubject(sub.id, configuredHours)}
                          className="ml-1 rounded-lg bg-slate-800 hover:bg-slate-700 p-1 text-slate-300 hover:text-white transition cursor-pointer"
                          title="Save this goal"
                        >
                          <Save className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Course Progress */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span className="text-slate-400">
                          {formatMinutes(actualMins)} / {configuredHours}h
                        </span>
                        <span
                          className="font-bold"
                          style={{ color: isMet ? '#34d399' : sub.color }}
                        >
                          {percent}%
                        </span>
                      </div>

                      <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.min(100, percent)}%`,
                            backgroundColor: isMet ? '#10b981' : sub.color,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
