import React, {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
} from 'react'
import { useSubjectsQuery } from '@/features/subjects/api/useSubjects'
import { useCreateStudySessionMutation } from '../api/useTimerData'
import { soundEffects } from '../utils/audio'
import {
  getNotificationPermission,
  requestNotificationPermission as requestNotifPerm,
  sendTimerNotification,
} from '../utils/notifications'
import type { TimerMode, PomodoroPhase, TimerSettings } from '../types'
import { DEFAULT_TIMER_SETTINGS } from '../types'
import {
  TimerContext,
  SETTINGS_STORAGE_KEY,
  type TimerContextType,
} from './timer-context-def'

export const TimerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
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

  // 2. Timer Mode & Phase states
  const [timerMode, setTimerMode] = useState<TimerMode>('pomodoro')
  const [pomodoroPhase, setPomodoroPhase] = useState<PomodoroPhase>('work')
  const [isRunning, setIsRunning] = useState<boolean>(false)
  const [completedPomodoros, setCompletedPomodoros] = useState<number>(0)

  // 3. Countdown & Stopwatch counters
  const [timeLeft, setTimeLeft] = useState<number>(() => settings.workMinutes * 60)
  const [stopwatchSeconds, setStopwatchSeconds] = useState<number>(0)

  // Start timestamps for accurate elapsed duration calculation and background tab sync
  const sessionStartTimeRef = useRef<Date | null>(null)
  const targetEndTimeRef = useRef<number | null>(null)

  // 4. Pre-session Linking state
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('')
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)
  const [selectedStudyBlockId, setSelectedStudyBlockId] = useState<string | null>(null)

  // 5. Data Queries & Mutations
  const { data: subjects = [] } = useSubjectsQuery()
  const createSessionMutation = useCreateStudySessionMutation()

  // 6. Notification status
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
  const updateSettings = useCallback(
    (newSettings: TimerSettings) => {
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
    },
    [isRunning, timerMode, pomodoroPhase],
  )

  // Session Logging Handler
  const handleLogCompletedSession = useCallback(
    async (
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
    },
    [effectiveSubjectId, selectedStudyBlockId, selectedTaskId, createSessionMutation],
  )

  // Phase transition logic for Pomodoro
  const advancePomodoroPhase = useCallback(
    (completedPhase: PomodoroPhase) => {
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
    },
    [
      settings,
      completedPomodoros,
      activeSubject,
      handleLogCompletedSession,
    ],
  )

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
  }, [isRunning, timerMode, pomodoroPhase, advancePomodoroPhase])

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
  const toggleStartPause = useCallback(() => {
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
  }, [isRunning, timeLeft, timerMode, settings.soundEnabled])

  // Reset current timer
  const handleReset = useCallback(() => {
    setIsRunning(false)
    targetEndTimeRef.current = null
    sessionStartTimeRef.current = null

    if (timerMode === 'pomodoro') {
      setTimeLeft(currentPhaseTotalSeconds)
    } else {
      setStopwatchSeconds(0)
    }
  }, [timerMode, currentPhaseTotalSeconds])

  // Skip current Pomodoro phase
  const handleSkipPhase = useCallback(() => {
    if (window.confirm(`Skip current ${pomodoroPhase.replace('_', ' ')}?`)) {
      setIsRunning(false)
      targetEndTimeRef.current = null
      sessionStartTimeRef.current = null

      if (pomodoroPhase === 'work') {
        const nextPhase: PomodoroPhase =
          (completedPomodoros + 1) % settings.longBreakInterval === 0
            ? 'long_break'
            : 'short_break'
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
  }, [pomodoroPhase, completedPomodoros, settings])

  // Manual finish & log for Stopwatch
  const handleFinishStopwatch = useCallback(async () => {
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
  }, [stopwatchSeconds, activeSubject, handleLogCompletedSession, settings])

  // Switch between Pomodoro and Stopwatch modes
  const handleSelectMode = useCallback(
    (mode: TimerMode) => {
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
    },
    [isRunning, currentPhaseTotalSeconds],
  )

  // Switch pomodoro phase manually
  const handleSelectPhase = useCallback(
    (phase: PomodoroPhase) => {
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
    },
    [isRunning, settings],
  )

  // Request notification permission wrapper
  const handleRequestNotificationPermission = useCallback(async () => {
    const perm = await requestNotifPerm()
    setNotifPermission(perm)
    return perm
  }, [])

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

  const formattedTime = timerMode === 'pomodoro' ? formattedCountdown : formattedStopwatch

  const progressPercent = useMemo(() => {
    if (timerMode === 'pomodoro') {
      if (currentPhaseTotalSeconds <= 0) return 0
      return Math.min(
        100,
        Math.max(0, ((currentPhaseTotalSeconds - timeLeft) / currentPhaseTotalSeconds) * 100),
      )
    }
    return 0
  }, [timerMode, currentPhaseTotalSeconds, timeLeft])

  const value = useMemo<TimerContextType>(
    () => ({
      settings,
      updateSettings,
      timerMode,
      setTimerMode,
      pomodoroPhase,
      setPomodoroPhase,
      isRunning,
      toggleStartPause,
      handleReset,
      handleSkipPhase,
      handleFinishStopwatch,
      handleSelectMode,
      handleSelectPhase,
      timeLeft,
      stopwatchSeconds,
      completedPomodoros,
      currentPhaseTotalSeconds,
      formattedTime,
      progressPercent,
      selectedSubjectId,
      setSelectedSubjectId,
      selectedTaskId,
      setSelectedTaskId,
      selectedStudyBlockId,
      setSelectedStudyBlockId,
      activeSubject,
      effectiveSubjectId,
      notifPermission,
      requestNotificationPermission: handleRequestNotificationPermission,
    }),
    [
      settings,
      updateSettings,
      timerMode,
      pomodoroPhase,
      isRunning,
      toggleStartPause,
      handleReset,
      handleSkipPhase,
      handleFinishStopwatch,
      handleSelectMode,
      handleSelectPhase,
      timeLeft,
      stopwatchSeconds,
      completedPomodoros,
      currentPhaseTotalSeconds,
      formattedTime,
      progressPercent,
      selectedSubjectId,
      selectedTaskId,
      selectedStudyBlockId,
      activeSubject,
      effectiveSubjectId,
      notifPermission,
      handleRequestNotificationPermission,
    ],
  )

  return <TimerContext.Provider value={value}>{children}</TimerContext.Provider>
}

