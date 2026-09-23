import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Play, Pause } from 'lucide-react'
import { useTimer } from '@/features/timer'

export const HeaderMiniTimer: React.FC = () => {
  const location = useLocation()
  const {
    timerMode,
    pomodoroPhase,
    isRunning,
    timeLeft,
    stopwatchSeconds,
    currentPhaseTotalSeconds,
    formattedTime,
    activeSubject,
    toggleStartPause,
  } = useTimer()

  // Do not show on the timer page itself
  if (location.pathname === '/timer') {
    return null
  }

  // Only show if running or session is in progress
  const hasActiveSession =
    timerMode === 'pomodoro'
      ? isRunning || timeLeft < currentPhaseTotalSeconds
      : isRunning || stopwatchSeconds > 0

  if (!hasActiveSession) {
    return null
  }

  const phaseLabel =
    timerMode === 'stopwatch'
      ? 'Stopwatch'
      : pomodoroPhase === 'work'
        ? 'Focus'
        : 'Break'

  const subjectColor = activeSubject?.color || '#6366f1'

  return (
    <div className="flex items-center">
      <Link
        to="/timer"
        className={`group flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs transition backdrop-blur-md ${
          isRunning
            ? 'border-indigo-500/40 bg-indigo-950/40 text-indigo-200 shadow-sm shadow-indigo-500/10 hover:border-indigo-400'
            : 'border-slate-800 bg-slate-900/80 text-slate-300 hover:border-slate-700'
        }`}
        title={`Click to open Focus Timer (${phaseLabel} - ${formattedTime})`}
        aria-label="Active focus session"
      >
        {/* Animated indicator or Subject color dot */}
        <span className="relative flex h-2 w-2">
          {isRunning && (
            <span
              className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
              style={{ backgroundColor: subjectColor }}
            />
          )}
          <span
            className="relative inline-flex rounded-full h-2 w-2"
            style={{ backgroundColor: subjectColor }}
          />
        </span>

        {/* Phase + Subject info */}
        <div className="flex items-center gap-1.5 font-medium">
          <span className="text-[11px] font-semibold text-slate-400 hidden lg:inline">
            {activeSubject?.name ? `${activeSubject.name} •` : ''}
          </span>
          <span
            className={`text-[11px] font-bold ${
              pomodoroPhase === 'work' ? 'text-indigo-400' : 'text-emerald-400'
            }`}
          >
            {phaseLabel}
          </span>
        </div>

        {/* Live Countdown / Stopwatch clock */}
        <span className="font-mono text-xs font-bold text-white tracking-wide">
          {formattedTime}
        </span>

        {/* Play/Pause Button */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            toggleStartPause()
          }}
          className={`flex h-6 w-6 items-center justify-center rounded-lg transition cursor-pointer ${
            isRunning
              ? 'bg-indigo-600/30 text-indigo-300 hover:bg-indigo-600 hover:text-white'
              : 'bg-emerald-600/30 text-emerald-300 hover:bg-emerald-600 hover:text-white'
          }`}
          title={isRunning ? 'Pause timer' : 'Resume timer'}
          aria-label={isRunning ? 'Pause timer' : 'Resume timer'}
        >
          {isRunning ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3 ml-0.5" />}
        </button>
      </Link>
    </div>
  )
}
