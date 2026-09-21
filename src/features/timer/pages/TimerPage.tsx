import React, { useState, useEffect, useRef, useMemo } from 'react'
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
import { useTodaySessionsQuery, useCreateStudySessionMutation } from '../api/useTimerData'
import { SessionLinkingBar } from '../components/SessionLinkingBar'
import { TodaySessionsList } from '../components/TodaySessionsList'
import { TimerSettingsModal } from '../components/TimerSettingsModal'
import { soundEffects } from '../utils/audio'
import {
  getNotificationPermission,
  requestNotificationPermission,
  sendTimerNotification,
} from '../utils/notifications'
import type { TimerMode, PomodoroPhase, TimerSettings } from '../types'
import { DEFAULT_TIMER_SETTINGS } from '../types'

const SETTINGS_STORAGE_KEY = 'deepfocus_timer_settings'

export const TimerPage: React.FC = () => {
  // 1. Settings state with localStorage persistence
  const [settings, setSettings] = useState<TimerSettings>(() => {
    try {
      const stored = localStorage.getItem(SETTINGS_STORAGE_KEY)
      if (stored) {
        return { ...DEFAULT_TIMER_SETTINGS, ...JSON.parse(stored) }
      }
    } catch {
      // Fallback
    }
    return DEFAULT_TIMER_SETTINGS
  })
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)

  // 2. Timer Mode & Phase states
  const [timerMode, setTimerMode] = useState<TimerMode>('pomodoro')
  const [pomodoroPhase, setPomodoroPhase] = useState<PomodoroPhase>('work')
  const [isRunning, setIsRunning] = useState<boolean>(false)
  const [completedPomodoros, setCompletedPomodoros] = useState<number>(0)

  // 3. Countdown & Stopwatch counters
  // For Pomodoro: timeLeft in seconds
  const [timeLeft, setTimeLeft] = useState<number>(() => settings.workMinutes * 60)
  // For Stopwatch: elapsedSeconds in seconds
  const [stopwatchSeconds, setStopwatchSeconds] = useState<number>(0)

  // Start timestamps for accurate elapsed duration calculation and background tab sync
  const sessionStartTimeRef = useRef<Date | null>(null)
  const targetEndTimeRef = useRef<number | null>(null)

  // 4. Pre-session Linking state
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('')
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)
  const [selectedStudyBlockId, setSelectedStudyBlockId] = useState<string | null>(null)

  // 5. Data Queries
  const { data: subjects = [], isLoading: subjectsLoading } = useSubjectsQuery()
  const { data: tasks = [] } = useTasksQuery()
  const { data: studyBlocks = [] } = useStudyBlocksQuery()
  const { data: todaySessions = [], isLoading: todaySessionsLoading } = useTodaySessionsQuery()

  // 6. Mutations
  const createSessionMutation = useCreateStudySessionMutation()

  // 7. Notification status
  const [notifPermission, setNotifPermission] = useState(getNotificationPermission())

  // Derive effective subject ID
  const effectiveSubjectId = selectedSubjectId || (subjects.length > 0 ? subjects[0].id : '')

  // Get active subject details
  const activeSubject = useMemo(
    () => subjects.find((s) => s.id === effectiveSubjectId),
    [subjects, effectiveSubjectId],
  )

  // Get current phase duration in seconds
  const currentPhaseTotalSeconds = useMemo(() => {
    if (pomodoroPhase === 'work') return settings.workMinutes * 60
    if (pomodoroPhase === 'short_break') return settings.shortBreakMinutes * 60
    return settings.longBreakMinutes * 60
  }, [pomodoroPhase, settings])

  // Save settings handler
  const handleSaveSettings = (newSettings: TimerSettings) => {
    setSettings(newSettings)
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(newSettings))
    } catch {
      // Storage error ignored
    }

    // If timer is not running, adjust timeLeft to match the new duration
    if (!isRunning && timerMode === 'pomodoro') {
      if (pomodoroPhase === 'work') {
        setTimeLeft(newSettings.workMinutes * 60)
      } else if (pomodoroPhase === 'short_break') {
        setTimeLeft(newSettings.shortBreakMinutes * 60)
      } else {
        setTimeLeft(newSettings.longBreakMinutes * 60)
      }
    }
  }

  // Session Logging Handler
  const handleLogCompletedSession = async (
    durationMinutes: number,
    mode: 'pomodoro' | 'manual',
    startedAtDate?: Date,
  ) => {
    if (!effectiveSubjectId) return
    const startedAt = (startedAtDate || sessionStartTimeRef.current || new Date()).toISOString()

    try {
      await createSessionMutation.mutateAsync({
        subject_id: effectiveSubjectId,
        duration_minutes: durationMinutes,
        started_at: startedAt,
        study_block_id: selectedStudyBlockId,
        task_id: selectedTaskId,
        mode,
      })
    } catch (err) {
      console.error('Failed to log study session:', err)
    }
  }

  // Phase transition logic for Pomodoro
  const advancePomodoroPhase = (completedPhase: PomodoroPhase) => {
    setIsRunning(false)
    targetEndTimeRef.current = null

    if (completedPhase === 'work') {
      // 1. Log session
      const startedAt =
        sessionStartTimeRef.current || new Date(Date.now() - settings.workMinutes * 60 * 1000)
      handleLogCompletedSession(settings.workMinutes, 'pomodoro', startedAt)

      // 2. Play sound & notify
      if (settings.soundEnabled) soundEffects.playSessionComplete()
      if (settings.notificationsEnabled) {
        sendTimerNotification('Focus Session Complete! 🎉', {
          body: `Great work focusing on ${activeSubject?.name || 'your studies'}! Time for a break.`,
        })
      }

      // 3. Increment pomodoro cycle count
      const nextCount = completedPomodoros + 1
      setCompletedPomodoros(nextCount)

      // 4. Decide next phase
      const isLongBreak = nextCount % settings.longBreakInterval === 0
      const nextPhase: PomodoroPhase = isLongBreak ? 'long_break' : 'short_break'
      setPomodoroPhase(nextPhase)
      const nextSeconds = isLongBreak
        ? settings.longBreakMinutes * 60
        : settings.shortBreakMinutes * 60
      setTimeLeft(nextSeconds)

      if (settings.autoStartBreaks) {
        setIsRunning(true)
        targetEndTimeRef.current = Date.now() + nextSeconds * 1000
      }
    } else {
      // Break finished
      if (settings.soundEnabled) soundEffects.playBreakComplete()
      if (settings.notificationsEnabled) {
        sendTimerNotification('Break Finished! ⚡', {
          body: `Ready to jump back into ${activeSubject?.name || 'your focus flow'}?`,
        })
      }

      setPomodoroPhase('work')
      const nextSeconds = settings.workMinutes * 60
      setTimeLeft(nextSeconds)

      if (settings.autoStartPomodoros) {
        sessionStartTimeRef.current = new Date()
        setIsRunning(true)
        targetEndTimeRef.current = Date.now() + nextSeconds * 1000
      }
    }
  }

  // Main Interval Timer Effect (with drift compensation & background tab safety)
  useEffect(() => {
    if (!isRunning) return

    const interval = setInterval(() => {
      if (timerMode === 'pomodoro') {
        if (targetEndTimeRef.current) {
          const remainingMs = targetEndTimeRef.current - Date.now()
          const remainingSec = Math.max(0, Math.round(remainingMs / 1000))
          setTimeLeft(remainingSec)

          if (remainingSec <= 0) {
            clearInterval(interval)
            advancePomodoroPhase(pomodoroPhase)
          }
        } else {
          setTimeLeft((prev) => {
            if (prev <= 1) {
              clearInterval(interval)
              advancePomodoroPhase(pomodoroPhase)
              return 0
            }
            return prev - 1
          })
        }
      } else {
        // Stopwatch mode (count-up)
        setStopwatchSeconds((prev) => prev + 1)
      }
    }, 1000)

    return () => clearInterval(interval)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning, timerMode, pomodoroPhase, settings, completedPomodoros, effectiveSubjectId])

  // Synchronize browser tab title
  useEffect(() => {
    if (!isRunning) {
      document.title = 'DeepFocus'
      return
    }

    if (timerMode === 'pomodoro') {
      const mins = Math.floor(timeLeft / 60)
      const secs = timeLeft % 60
      const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
      const label = pomodoroPhase === 'work' ? 'Focus' : 'Break'
      document.title = `(${formatted}) ${label} | DeepFocus`
    } else {
      const mins = Math.floor(stopwatchSeconds / 60)
      const secs = stopwatchSeconds % 60
      const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
      document.title = `(${formatted}) Stopwatch | DeepFocus`
    }

    return () => {
      document.title = 'DeepFocus'
    }
  }, [isRunning, timeLeft, stopwatchSeconds, timerMode, pomodoroPhase])

  // Start / Pause Controls
  const toggleStartPause = () => {
    if (!isRunning) {
      // Starting
      if (!sessionStartTimeRef.current) {
        sessionStartTimeRef.current = new Date()
      }
      if (timerMode === 'pomodoro') {
        targetEndTimeRef.current = Date.now() + timeLeft * 1000
      }
      if (settings.soundEnabled) soundEffects.playTick()
      setIsRunning(true)
    } else {
      // Pausing
      setIsRunning(false)
      targetEndTimeRef.current = null
      if (settings.soundEnabled) soundEffects.playTick()
    }
  }

  // Reset current timer
  const handleReset = () => {
    setIsRunning(false)
    targetEndTimeRef.current = null
    sessionStartTimeRef.current = null

    if (timerMode === 'pomodoro') {
      setTimeLeft(currentPhaseTotalSeconds)
    } else {
      setStopwatchSeconds(0)
    }
  }

  // Skip current Pomodoro phase
  const handleSkipPhase = () => {
    if (window.confirm(`Skip current ${pomodoroPhase.replace('_', ' ')}?`)) {
      setIsRunning(false)
      targetEndTimeRef.current = null
      sessionStartTimeRef.current = null

      if (pomodoroPhase === 'work') {
        const nextPhase: PomodoroPhase =
          (completedPomodoros + 1) % settings.longBreakInterval === 0 ? 'long_break' : 'short_break'
        setPomodoroPhase(nextPhase)
        setTimeLeft(
          nextPhase === 'long_break'
            ? settings.longBreakMinutes * 60
            : settings.shortBreakMinutes * 60,
        )
      } else {
        setPomodoroPhase('work')
        setTimeLeft(settings.workMinutes * 60)
      }
    }
  }

  // Manual finish & log for Stopwatch
  const handleFinishStopwatch = async () => {
    const elapsedMinutes = Math.max(1, Math.round(stopwatchSeconds / 60))
    const confirmMsg =
      stopwatchSeconds < 60
        ? `Log this short session as 1 minute of focus for ${activeSubject?.name || 'subject'}?`
        : `Finish and log ${elapsedMinutes} minutes of focus for ${activeSubject?.name || 'subject'}?`

    if (window.confirm(confirmMsg)) {
      setIsRunning(false)
      const startedAt =
        sessionStartTimeRef.current || new Date(Date.now() - stopwatchSeconds * 1000)
      await handleLogCompletedSession(elapsedMinutes, 'manual', startedAt)

      if (settings.soundEnabled) soundEffects.playSessionComplete()
      if (settings.notificationsEnabled) {
        sendTimerNotification('Study Session Logged! 🎉', {
          body: `Logged ${elapsedMinutes} min of manual focus for ${activeSubject?.name || 'subject'}.`,
        })
      }

      setStopwatchSeconds(0)
      sessionStartTimeRef.current = null
    }
  }

  // Switch between Pomodoro and Stopwatch modes
  const handleSelectMode = (mode: TimerMode) => {
    if (isRunning) {
      if (!window.confirm('Switching modes will reset the running timer. Continue?')) {
        return
      }
    }
    setIsRunning(false)
    targetEndTimeRef.current = null
    sessionStartTimeRef.current = null
    setTimerMode(mode)

    if (mode === 'pomodoro') {
      setTimeLeft(currentPhaseTotalSeconds)
    } else {
      setStopwatchSeconds(0)
    }
  }

  // Switch pomodoro phase manually
  const handleSelectPhase = (phase: PomodoroPhase) => {
    if (isRunning) {
      if (!window.confirm('Switching interval will pause the current timer. Continue?')) {
        return
      }
    }
    setIsRunning(false)
    targetEndTimeRef.current = null
    sessionStartTimeRef.current = null
    setPomodoroPhase(phase)

    if (phase === 'work') setTimeLeft(settings.workMinutes * 60)
    else if (phase === 'short_break') setTimeLeft(settings.shortBreakMinutes * 60)
    else setTimeLeft(settings.longBreakMinutes * 60)
  }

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
              handleSaveSettings({ ...settings, soundEnabled: !settings.soundEnabled })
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
                setNotifPermission(status)
                if (status === 'granted') {
                  handleSaveSettings({ ...settings, notificationsEnabled: true })
                }
              } else {
                handleSaveSettings({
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
        onSave={handleSaveSettings}
      />
    </div>
  )
}
