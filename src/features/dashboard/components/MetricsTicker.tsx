import React from 'react'
import { Link } from 'react-router-dom'
import { Flame, Target, BookOpen, ArrowRight, Play } from 'lucide-react'
import { Card } from '@/components/common/Card'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { useTimer } from '@/features/timer'

interface MetricsTickerProps {
  streak: {
    currentStreak: number
    longestStreak: number
    totalDaysStudied: number
    lastStudiedDate: string | null
    isActiveToday: boolean
  }
  actualMinutes: number
  targetMinutes: number
  courseCount: number
  totalCredits: number
  pendingTasksCount: number
}

export const MetricsTicker: React.FC<MetricsTickerProps> = ({
  streak,
  actualMinutes,
  targetMinutes,
  courseCount,
  totalCredits,
  pendingTasksCount,
}) => {
  const { isRunning, formattedTime, timerMode } = useTimer()

  const goalPercentage = Math.round((actualMinutes / (targetMinutes || 1)) * 100)
  const isGoalMet = actualMinutes >= targetMinutes

  const formatHoursMinutes = (minutes: number) => {
    const h = Math.floor(minutes / 60)
    const m = minutes % 60
    if (h > 0) return `${h}h ${m > 0 ? `${m}m` : ''}`
    return `${m}m`
  }

  return (
    <Card className="p-3 border-slate-800 bg-slate-900/60 backdrop-blur-md">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Metric 1: Streak */}
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Flame className="h-4 w-4 fill-amber-400/20" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-white font-mono">
                {streak.currentStreak} {streak.currentStreak === 1 ? 'day' : 'days'}
              </span>
              {streak.isActiveToday ? (
                <Badge variant="emerald" size="sm">
                  Active
                </Badge>
              ) : (
                <Badge variant="amber" size="sm">
                  Pending
                </Badge>
              )}
            </div>
            <p className="text-[11px] text-slate-400">
              Best: <span className="font-mono text-slate-300">{streak.longestStreak}d</span>
            </p>
          </div>
        </div>

        {/* Divider on desktop */}
        <div className="hidden lg:block h-6 w-px bg-slate-800" />

        {/* Metric 2: Weekly Goal Progress */}
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Target className="h-4 w-4" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-white font-mono">
                {formatHoursMinutes(actualMinutes)} / {formatHoursMinutes(targetMinutes)}
              </span>
              <span className="text-[11px] font-mono text-slate-400">{goalPercentage}%</span>
            </div>
            <div className="h-1.5 w-28 sm:w-36 rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isGoalMet ? 'bg-emerald-500' : 'bg-indigo-500'
                }`}
                style={{ width: `${Math.min(100, goalPercentage)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Divider on desktop */}
        <div className="hidden lg:block h-6 w-px bg-slate-800" />

        {/* Metric 3: Academic Load */}
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800/80 text-slate-300 border border-slate-750">
            <BookOpen className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-white font-mono">
                {courseCount} courses
              </span>
              <span className="text-[11px] text-slate-500 font-mono">({totalCredits} cr)</span>
            </div>
            <p className="text-[11px] text-slate-400">
              <span className="font-mono text-slate-300">{pendingTasksCount}</span> pending tasks
            </p>
          </div>
        </div>

        {/* Divider on desktop */}
        <div className="hidden lg:block h-6 w-px bg-slate-800" />

        {/* Action: Focus launcher or active timer status */}
        <div className="flex items-center gap-2 shrink-0">
          {isRunning ? (
            <Link to="/timer">
              <Button
                variant="outline"
                size="sm"
                className="border-indigo-500/40 bg-indigo-950/30 text-indigo-300 hover:bg-indigo-900/40 text-xs"
              >
                <span className="relative flex h-2 w-2 mr-1">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500" />
                </span>
                {timerMode === 'pomodoro' ? 'Focusing' : 'Stopwatch'}: {formattedTime}
              </Button>
            </Link>
          ) : (
            <Link to="/timer">
              <Button
                variant="primary"
                size="sm"
                icon={<Play className="h-3.5 w-3.5 fill-current" />}
                className="text-xs"
              >
                Start Focus Session
              </Button>
            </Link>
          )}

          <Link to="/metrics" className="text-slate-400 hover:text-slate-200 p-1.5 transition" title="View detailed metrics">
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </Card>
  )
}
