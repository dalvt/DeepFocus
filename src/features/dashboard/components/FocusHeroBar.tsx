import React from 'react'
import { Link } from 'react-router-dom'
import { Timer, Play, Pause, Flame, Target, ArrowUpRight } from 'lucide-react'
import { Card } from '@/components/common/Card'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { useTimer } from '@/features/timer'

interface FocusHeroBarProps {
  streak: {
    currentStreak: number
    longestStreak: number
    isActiveToday: boolean
  }
  actualMinutes: number
  targetMinutes: number
}

export const FocusHeroBar: React.FC<FocusHeroBarProps> = ({
  streak,
  actualMinutes,
  targetMinutes,
}) => {
  const {
    isRunning,
    formattedTime,
    timerMode,
    pomodoroPhase,
    activeSubject,
    toggleStartPause,
  } = useTimer()

  const goalPercentage = Math.round((actualMinutes / (targetMinutes || 1)) * 100)

  return (
    <Card className="p-4 border-slate-800 bg-slate-900/60 backdrop-blur-md shadow-sm">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Left: Streak & Daily status */}
        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Flame className="h-4 w-4 fill-amber-400/20" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-white font-mono">
                  {streak.currentStreak} {streak.currentStreak === 1 ? 'day' : 'days'}
                </span>
                {streak.isActiveToday ? (
                  <Badge variant="emerald" size="sm">
                    Active
                  </Badge>
                ) : (
                  <Badge variant="amber" size="sm">
                    Streak at risk
                  </Badge>
                )}
              </div>
              <p className="text-[11px] text-slate-400">
                Best: <span className="font-mono text-slate-300">{streak.longestStreak}d</span>
              </p>
            </div>
          </div>
        </div>

        {/* Center: The Focus Station Launcher */}
        <div className="flex items-center gap-3 w-full sm:w-auto justify-center bg-slate-950/70 p-1.5 rounded-xl border border-slate-800/80">
          {/* Time readout */}
          <div className="flex items-center gap-2 px-3 py-1 font-mono text-sm font-semibold text-white">
            <Timer className={`h-4 w-4 ${isRunning ? 'text-indigo-400 animate-pulse' : 'text-slate-400'}`} />
            <span>{formattedTime}</span>
            {activeSubject && (
              <span
                className="hidden md:inline-flex items-center gap-1 text-[10px] font-sans px-1.5 py-0.2 rounded border"
                style={{
                  backgroundColor: `${activeSubject.color}15`,
                  borderColor: `${activeSubject.color}30`,
                  color: activeSubject.color,
                }}
              >
                {activeSubject.name}
              </span>
            )}
          </div>

          {/* Action Trigger */}
          <Button
            variant={isRunning ? 'secondary' : 'primary'}
            size="sm"
            onClick={toggleStartPause}
            icon={
              isRunning ? (
                <Pause className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Play className="h-3.5 w-3.5 fill-current" />
              )
            }
            className="text-xs font-medium"
          >
            {isRunning ? (
              pomodoroPhase === 'work' ? 'Pause Focus' : 'Pause Break'
            ) : (
              timerMode === 'pomodoro' ? 'Start Focus Session' : 'Start Stopwatch'
            )}
          </Button>

          {/* Direct link to full timer */}
          <Link
            to="/timer"
            className="text-slate-400 hover:text-white p-1 rounded-md transition"
            title="Open Fullscreen Focus Timer"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Right: Weekly Goal percentage */}
        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <Target className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-white">Weekly Goal</span>
                <span className="text-xs font-mono font-bold text-indigo-400">
                  {goalPercentage}%
                </span>
              </div>
              <div className="h-1.5 w-24 rounded-full bg-slate-800 overflow-hidden mt-1">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    goalPercentage >= 100 ? 'bg-emerald-500' : 'bg-indigo-500'
                  }`}
                  style={{ width: `${Math.min(100, goalPercentage)}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </Card>
  )
}
