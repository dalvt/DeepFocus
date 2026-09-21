import React from 'react'
import { Flame, Award, Clock, Sparkles } from 'lucide-react'
import { Card } from '@/components/common/Card'
import type { StreakStats } from '../types'

interface StreakHeroCardProps {
  streak: StreakStats
  totalHours: number
  totalSessions: number
  weeklyAverageHours: number
}

export const StreakHeroCard: React.FC<StreakHeroCardProps> = ({
  streak,
  totalHours,
  totalSessions,
  weeklyAverageHours,
}) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      {/* 1. Main Streak Hero Card */}
      <Card className="relative overflow-hidden p-5 border-amber-500/20 bg-gradient-to-br from-amber-950/30 via-slate-900/80 to-slate-950 md:col-span-1 flex flex-col justify-between">
        <div className="pointer-events-none absolute -right-6 -top-6 h-28 w-28 rounded-full bg-amber-500/10 blur-2xl" />

        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-400/90 flex items-center gap-1.5">
            <Flame className="h-4 w-4 text-amber-400 fill-amber-400" />
            Current Streak
          </span>
          {streak.isActiveToday ? (
            <span className="inline-flex items-center rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
              Active Today
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] font-bold text-amber-400">
              Pending Today
            </span>
          )}
        </div>

        <div className="my-3">
          <div className="flex items-baseline gap-1.5">
            <span className="text-4xl sm:text-5xl font-black tracking-tight text-white font-mono">
              {streak.currentStreak}
            </span>
            <span className="text-sm font-semibold text-slate-400">
              {streak.currentStreak === 1 ? 'day' : 'days'}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            {streak.isActiveToday
              ? 'Study logged today! Streak secured.'
              : streak.currentStreak > 0
                ? 'Complete a session today to keep your streak!'
                : 'Complete a study session to kick off a new streak.'}
          </p>
        </div>

        <div className="flex items-center justify-between border-t border-slate-800/80 pt-2.5 text-[11px] text-slate-400">
          <span>Personal Best:</span>
          <span className="font-bold text-amber-300">{streak.longestStreak} days</span>
        </div>
      </Card>

      {/* 2. Total Hours Studied */}
      <Card className="p-5 border-slate-800 bg-slate-900/60 backdrop-blur-sm flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-400">Total Focus Time</span>
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400">
            <Clock className="h-3.5 w-3.5" />
          </div>
        </div>

        <div className="my-3">
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-black text-white font-mono">{totalHours}</span>
            <span className="text-sm font-semibold text-slate-400">hours</span>
          </div>
          <p className="text-[11px] text-indigo-400 font-medium mt-1">All-time recorded flow</p>
        </div>

        <div className="flex items-center justify-between border-t border-slate-800/80 pt-2.5 text-[11px] text-slate-400">
          <span>Days active:</span>
          <span className="font-semibold text-slate-200">{streak.totalDaysStudied} days</span>
        </div>
      </Card>

      {/* 3. Weekly Average Hours */}
      <Card className="p-5 border-slate-800 bg-slate-900/60 backdrop-blur-sm flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-400">Weekly Average</span>
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-400">
            <Sparkles className="h-3.5 w-3.5" />
          </div>
        </div>

        <div className="my-3">
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-black text-white font-mono">{weeklyAverageHours}</span>
            <span className="text-sm font-semibold text-slate-400">h / wk</span>
          </div>
          <p className="text-[11px] text-cyan-400 font-medium mt-1">Consistency pace</p>
        </div>

        <div className="flex items-center justify-between border-t border-slate-800/80 pt-2.5 text-[11px] text-slate-400">
          <span>Target pace:</span>
          <span className="font-semibold text-slate-200">10.0h / wk</span>
        </div>
      </Card>

      {/* 4. Completed Sessions */}
      <Card className="p-5 border-slate-800 bg-slate-900/60 backdrop-blur-sm flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-400">Completed Sessions</span>
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
            <Award className="h-3.5 w-3.5" />
          </div>
        </div>

        <div className="my-3">
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-black text-white font-mono">{totalSessions}</span>
            <span className="text-sm font-semibold text-slate-400">sessions</span>
          </div>
          <p className="text-[11px] text-emerald-400 font-medium mt-1">Pomodoros & Stopwatch</p>
        </div>

        <div className="flex items-center justify-between border-t border-slate-800/80 pt-2.5 text-[11px] text-slate-400">
          <span>Avg session:</span>
          <span className="font-semibold text-slate-200">
            {totalSessions > 0 ? `${Math.round((totalHours * 60) / totalSessions)} min` : '—'}
          </span>
        </div>
      </Card>
    </div>
  )
}
