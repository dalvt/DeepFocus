import React, { useState } from 'react'
import { Target, CheckCircle2, Sliders } from 'lucide-react'
import { Card } from '@/components/common/Card'
import { Button } from '@/components/common/Button'
import type { GoalProgressItem } from '../types'
import type { Subject } from '@/types/database.types'
import { GoalModal } from './GoalModal'

interface GoalProgressCardProps {
  items: GoalProgressItem[]
  subjects: Subject[]
}

export const GoalProgressCard: React.FC<GoalProgressCardProps> = ({ items, subjects }) => {
  const [isModalOpen, setIsModalOpen] = useState(false)

  const overall = items.find((i) => i.subjectId === null)
  const subjectItems = items.filter((i) => i.subjectId !== null)

  const formatHoursMinutes = (minutes: number) => {
    const h = Math.floor(minutes / 60)
    const m = minutes % 60
    if (h > 0) return `${h}h ${m > 0 ? `${m}m` : ''}`
    return `${m}m`
  }

  return (
    <Card className="p-5 border-slate-800 bg-slate-900/60 backdrop-blur-sm space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Target className="h-4 w-4 text-indigo-400" />
            Weekly Goals & Progress
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Actual time vs targets from the goals table
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          icon={<Sliders className="h-3.5 w-3.5" />}
          onClick={() => setIsModalOpen(true)}
          className="text-xs"
        >
          Adjust Targets
        </Button>
      </div>

      {/* 1. Overall Weekly Target Hero Progress */}
      {overall && (
        <div className="rounded-2xl border border-indigo-500/20 bg-gradient-to-r from-indigo-950/40 to-slate-900/40 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                Overall Weekly Target
              </span>
              {overall.isMet && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[11px] font-semibold text-emerald-400">
                  <CheckCircle2 className="h-3 w-3" />
                  Target Met!
                </span>
              )}
            </div>

            <div className="text-xs font-mono">
              <span className="font-bold text-white">
                {formatHoursMinutes(overall.actualMinutes)}
              </span>
              <span className="text-slate-400"> / {formatHoursMinutes(overall.goalMinutes)}</span>
              <span className="text-indigo-400 ml-1.5 font-bold">({overall.percentage}%)</span>
            </div>
          </div>

          {/* Progress bar */}
          <div className="h-2.5 w-full rounded-full bg-slate-800/90 overflow-hidden p-0.5">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                overall.isMet
                  ? 'bg-gradient-to-r from-emerald-500 to-emerald-400 shadow-sm shadow-emerald-500/50'
                  : 'bg-gradient-to-r from-indigo-500 to-cyan-400'
              }`}
              style={{ width: `${Math.min(100, overall.percentage)}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>
              {overall.isMet
                ? `Exceeded weekly goal by ${formatHoursMinutes(overall.actualMinutes - overall.goalMinutes)}!`
                : `${formatHoursMinutes(overall.remainingMinutes)} needed to reach goal`}
            </span>
            <span className="text-slate-500">Resets every Monday</span>
          </div>
        </div>
      )}

      {/* 2. Per-Subject Progress Bars */}
      <div className="space-y-4">
        <h4 className="text-xs font-semibold text-slate-300">Per-Subject Focus Targets</h4>

        {subjectItems.length === 0 ? (
          <p className="text-xs text-slate-500 py-2">
            No subjects configured yet. Add subjects to track course goals.
          </p>
        ) : (
          <div className="space-y-3">
            {subjectItems.map((item) => (
              <div
                key={item.subjectId}
                className="rounded-xl border border-slate-800/80 bg-slate-950/40 p-3 space-y-2 hover:border-slate-700/80 transition"
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="font-semibold text-slate-200 truncate">{item.title}</span>
                    {item.isMet && (
                      <span className="hidden sm:inline text-[10px] text-emerald-400 font-bold bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.2 rounded">
                        Done!
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0 font-mono">
                    <span className="text-slate-300 font-semibold">
                      {formatHoursMinutes(item.actualMinutes)}
                    </span>
                    <span className="text-slate-500">/ {formatHoursMinutes(item.goalMinutes)}</span>
                    <span
                      className="font-bold rounded px-1.5 py-0.2 text-[11px]"
                      style={{
                        backgroundColor: item.isMet
                          ? 'rgba(16, 185, 129, 0.15)'
                          : 'rgba(99, 102, 241, 0.15)',
                        color: item.isMet ? '#34d399' : '#818cf8',
                      }}
                    >
                      {item.percentage}%
                    </span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(100, item.percentage)}%`,
                      backgroundColor: item.isMet ? '#10b981' : item.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Goal Setting Modal */}
      <GoalModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        subjects={subjects}
        currentGoals={items.map((i) => ({
          subjectId: i.subjectId,
          goalMinutes: i.goalMinutes,
        }))}
      />
    </Card>
  )
}
