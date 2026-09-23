import React, { useState } from 'react'
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  Settings2,
  Volume2,
  VolumeX,
  Bell,
  Sparkles,
  Timer as TimerIcon,
  CheckCircle2,
} from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Card } from '@/components/common/Card'
import { Button } from '@/components/common/Button'
import { useSubjectsQuery } from '@/features/subjects/api/useSubjects'
import { useTasksQuery } from '@/features/tasks/api/useTasks'
import { useStudyBlocksQuery } from '@/features/calendar/api/useCalendarData'
import { useTodaySessionsQuery } from '../api/useTimerData'
import { SessionLinkingBar } from '../components/SessionLinkingBar'
import { TodaySessionsList } from '../components/TodaySessionsList'
import { TimerSettingsModal } from '../components/TimerSettingsModal'
import { useTimer } from '../hooks/useTimer'

export const TimerPage: React.FC = () => {
  const {
    settings,
    updateSettings,
    timerMode,
    pomodoroPhase,
    isRunning,
    completedPomodoros,
    timeLeft,
    stopwatchSeconds,
    currentPhaseTotalSeconds,
    setSelectedSubjectId,
    selectedTaskId,
    setSelectedTaskId,
    selectedStudyBlockId,
    setSelectedStudyBlockId,
    activeSubject,
    effectiveSubjectId,
    notifPermission,
    requestNotificationPermission,
    toggleStartPause,
    handleReset,
    handleSkipPhase,
    handleFinishStopwatch,
    handleSelectMode,
    handleSelectPhase,
  } = useTimer()

  const [isSettingsOpen, setIsSettingsOpen] = useState(false)

  // Data Queries
  const { data: subjects = [], isLoading: subjectsLoading } = useSubjectsQuery()
  const { data: tasks = [] } = useTasksQuery()
  const { data: studyBlocks = [] } = useStudyBlocksQuery()
  const { data: todaySessions = [], isLoading: todaySessionsLoading } = useTodaySessionsQuery()

  // Format times for display
  const minutes = Math.floor(timeLeft / 60)
  const seconds = timeLeft % 60
  const formattedCountdown = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`

  const swHours = Math.floor(stopwatchSeconds / 3600)
  const swMinutes = Math.floor((stopwatchSeconds % 3600) / 60)
  const swSecs = stopwatchSeconds % 60
  const formattedStopwatch =
    swHours > 0
      ? `${String(swHours).padStart(2, '0')}:${String(swMinutes).padStart(2, '0')}:${String(swSecs).padStart(2, '0')}`
      : `${String(swMinutes).padStart(2, '0')}:${String(swSecs).padStart(2, '0')}`

  // Calculate progress percentage
  const pomodoroProgressPercent =
    currentPhaseTotalSeconds > 0
      ? Math.min(
          100,
          Math.max(0, ((currentPhaseTotalSeconds - timeLeft) / currentPhaseTotalSeconds) * 100),
        )
      : 0


  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageHeader
          title="Focus Timer"
          description="Enter deep flow states with customizable Pomodoro intervals and stopwatch logging."
        />

        <div className="flex items-center gap-2">
          {/* Audio Chime Quick Toggle */}
          <button
            onClick={() =>
              updateSettings({ ...settings, soundEnabled: !settings.soundEnabled })
            }
            className={`flex h-9 w-9 items-center justify-center rounded-xl border transition cursor-pointer ${
              settings.soundEnabled
                ? 'border-indigo-500/30 bg-indigo-500/15 text-indigo-400'
                : 'border-slate-800 bg-slate-900 text-slate-500 hover:text-slate-300'
            }`}
            title={settings.soundEnabled ? 'Chime sound enabled' : 'Chime sound muted'}
          >
            {settings.soundEnabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
          </button>

          {/* Browser Notification Quick Toggle / Status */}
          <button
            onClick={async () => {
              if (notifPermission !== 'granted') {
                const status = await requestNotificationPermission()
                if (status === 'granted') {
                  updateSettings({ ...settings, notificationsEnabled: true })
                }
              } else {
                updateSettings({
                  ...settings,
                  notificationsEnabled: !settings.notificationsEnabled,
                })
              }
            }}
            className={`flex h-9 w-9 items-center justify-center rounded-xl border transition cursor-pointer ${
              settings.notificationsEnabled && notifPermission === 'granted'
                ? 'border-indigo-500/30 bg-indigo-500/15 text-indigo-400'
                : 'border-slate-800 bg-slate-900 text-slate-500 hover:text-slate-300'
            }`}
            title="Desktop Notifications"
          >
            <Bell className="h-4 w-4" />
          </button>

          {/* Settings Modal Trigger */}
          <Button
            variant="outline"
            size="sm"
            icon={<Settings2 className="h-4 w-4" />}
            onClick={() => setIsSettingsOpen(true)}
          >
            Timer Settings
          </Button>
        </div>
      </div>

      <div className="mx-auto max-w-2xl space-y-6">
        {/* Pre-Session Context Selector */}
        <SessionLinkingBar
          subjects={subjects}
          tasks={tasks}
          studyBlocks={studyBlocks}
          selectedSubjectId={effectiveSubjectId}
          selectedTaskId={selectedTaskId}
          selectedStudyBlockId={selectedStudyBlockId}
          onSelectSubject={setSelectedSubjectId}
          onSelectTask={setSelectedTaskId}
          onSelectStudyBlock={setSelectedStudyBlockId}
          disabled={isRunning}
        />

        {/* Mode Selector Tabs (Pomodoro vs Stopwatch) */}
        <div className="flex items-center justify-center gap-1 rounded-2xl border border-slate-800 bg-slate-900/60 p-1.5 backdrop-blur-sm">
          <button
            onClick={() => handleSelectMode('pomodoro')}
            className={`flex items-center gap-2 rounded-xl px-5 py-2 text-xs font-semibold transition cursor-pointer ${
              timerMode === 'pomodoro'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Pomodoro Interval
          </button>

          <button
            onClick={() => handleSelectMode('stopwatch')}
            className={`flex items-center gap-2 rounded-xl px-5 py-2 text-xs font-semibold transition cursor-pointer ${
              timerMode === 'stopwatch'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <TimerIcon className="h-3.5 w-3.5" />
            Manual Stopwatch
          </button>
        </div>

        {/* Main Timer Display Card */}
        <Card className="relative flex flex-col items-center justify-center py-10 px-6 text-center border-indigo-500/20 bg-gradient-to-b from-slate-900/90 via-slate-950 to-slate-950 shadow-2xl overflow-hidden">
          {/* Ambient background glow matching active subject color */}
          {activeSubject && (
            <div
              className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-64 w-64 rounded-full opacity-15 blur-3xl transition-all duration-700"
              style={{ backgroundColor: activeSubject.color }}
            />
          )}

          {/* Pomodoro Subtabs (Focus / Short Break / Long Break) */}
          {timerMode === 'pomodoro' && (
            <div className="mb-6 flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-slate-800/90 bg-slate-950/70 p-1">
              <button
                onClick={() => handleSelectPhase('work')}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  pomodoroPhase === 'work'
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                Focus ({settings.workMinutes}m)
              </button>

              <button
                onClick={() => handleSelectPhase('short_break')}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  pomodoroPhase === 'short_break'
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                Short Break ({settings.shortBreakMinutes}m)
              </button>

              <button
                onClick={() => handleSelectPhase('long_break')}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  pomodoroPhase === 'long_break'
                    ? 'bg-cyan-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                Long Break ({settings.longBreakMinutes}m)
              </button>
            </div>
          )}

          {/* Pomodoro Cadence / Cycle Dots */}
          {timerMode === 'pomodoro' && (
            <div className="mb-4 flex items-center gap-2">
              <span className="text-[11px] font-medium text-slate-400">
                Cycle #{Math.floor(completedPomodoros / settings.longBreakInterval) + 1}:
              </span>
              <div className="flex items-center gap-1.5">
                {Array.from({ length: settings.longBreakInterval }).map((_, idx) => {
                  const isFilled = idx < completedPomodoros % settings.longBreakInterval
                  return (
                    <span
                      key={idx}
                      className={`h-2.5 w-2.5 rounded-full transition-all duration-300 ${
                        isFilled
                          ? 'bg-indigo-400 ring-2 ring-indigo-400/30'
                          : 'bg-slate-800 border border-slate-700'
                      }`}
                      title={`Pomodoro ${idx + 1}`}
                    />
                  )
                })}
              </div>
              <span className="text-[11px] font-mono text-slate-400 ml-1">
                ({completedPomodoros % settings.longBreakInterval}/{settings.longBreakInterval})
              </span>
            </div>
          )}

          {/* Stopwatch Mode Indicator */}
          {timerMode === 'stopwatch' && (
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-cyan-500/20 bg-cyan-500/10 px-4 py-1 text-xs font-medium text-cyan-300">
              <TimerIcon className="h-3.5 w-3.5" />
              <span>Count-up Stopwatch Mode</span>
            </div>
          )}

          {/* Large Digits Display */}
          <div className="relative my-2 select-none">
            <span
              className={`font-mono text-6xl sm:text-8xl md:text-9xl font-black tracking-tight transition-colors duration-300 ${
                isRunning ? 'text-white' : 'text-slate-300'
              }`}
            >
              {timerMode === 'pomodoro' ? formattedCountdown : formattedStopwatch}
            </span>
          </div>

          {/* Progress Bar (Pomodoro only) */}
          {timerMode === 'pomodoro' && (
            <div className="mt-6 w-full max-w-md">
              <div className="flex justify-between text-[11px] text-slate-400 mb-1.5 px-1 font-mono">
                <span>{Math.round(pomodoroProgressPercent)}% completed</span>
                <span>{formattedCountdown} left</span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-800/80 overflow-hidden p-0.5">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    pomodoroPhase === 'work'
                      ? 'bg-gradient-to-r from-indigo-500 to-indigo-400'
                      : pomodoroPhase === 'short_break'
                        ? 'bg-gradient-to-r from-emerald-500 to-emerald-400'
                        : 'bg-gradient-to-r from-cyan-500 to-cyan-400'
                  }`}
                  style={{ width: `${pomodoroProgressPercent}%` }}
                />
              </div>
            </div>
          )}

          {/* Controls */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {/* Play / Pause Primary Button */}
            <Button
              variant={isRunning ? 'secondary' : 'primary'}
              size="lg"
              className="px-8 text-base font-semibold shadow-indigo-600/30 min-w-[160px]"
              icon={isRunning ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
              onClick={toggleStartPause}
              disabled={subjectsLoading || subjects.length === 0}
            >
              {isRunning ? 'Pause' : 'Start Focus'}
            </Button>

            {/* Stopwatch specific: Finish & Log Session Button */}
            {timerMode === 'stopwatch' && (
              <Button
                variant="primary"
                size="lg"
                icon={<CheckCircle2 className="h-5 w-5 text-emerald-300" />}
                className="bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/25 border-emerald-500/30"
                onClick={handleFinishStopwatch}
                disabled={stopwatchSeconds === 0}
              >
                Log Session
              </Button>
            )}

            {/* Reset Button */}
            <Button
              variant="outline"
              size="lg"
              icon={<RotateCcw className="h-4 w-4" />}
              onClick={handleReset}
              title="Reset timer"
              disabled={
                timerMode === 'pomodoro'
                  ? timeLeft === currentPhaseTotalSeconds && !isRunning
                  : stopwatchSeconds === 0 && !isRunning
              }
            >
              Reset
            </Button>

            {/* Skip Phase Button (Pomodoro only) */}
            {timerMode === 'pomodoro' && (
              <Button
                variant="ghost"
                size="lg"
                icon={<SkipForward className="h-4 w-4" />}
                onClick={handleSkipPhase}
                title="Skip to next phase"
              >
                Skip
              </Button>
            )}
          </div>

          {/* Missing Subject Warning */}
          {subjects.length === 0 && !subjectsLoading && (
            <div className="mt-6 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300 max-w-sm text-center">
              Please create at least one subject in the Subjects page to track your focus sessions.
            </div>
          )}
        </Card>

        {/* Today's Completed Sessions Feed */}
        <TodaySessionsList sessions={todaySessions} isLoading={todaySessionsLoading} />
      </div>

      {/* Settings Modal */}
      <TimerSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onSave={updateSettings}
      />
    </div>
  )
}
