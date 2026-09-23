import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bell,
  Sparkles,
  LogOut,
  Loader2,
  ShieldCheck,
  Sun,
  Moon,
  Smartphone,
  CheckCircle2,
  AlertCircle,
  Volume2,
} from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Card } from '@/components/common/Card'
import { Button } from '@/components/common/Button'
import { Badge } from '@/components/common/Badge'
import { useAuth } from '@/features/auth'
import { useTheme } from '@/context/ThemeContext'
import { useTimer } from '@/features/timer'
import { BackupExportSection } from '../components/BackupExportSection'

export const SettingsPage: React.FC = () => {
  const { user, signOut } = useAuth()
  const { theme, setTheme } = useTheme()
  const { settings, updateSettings, notifPermission, requestNotificationPermission } = useTimer()
  const navigate = useNavigate()
  const [loggingOut, setLoggingOut] = useState(false)

  // Local form state for timer and notification settings
  const [timerForm, setTimerForm] = useState(settings)
  const [streakReminder, setStreakReminder] = useState(() => {
    try {
      return localStorage.getItem('deepfocus_streak_reminder') !== 'false'
    } catch {
      return true
    }
  })
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const handleSaveTimerPreferences = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    setSaveError(null)

    const work = Number(timerForm.workMinutes)
    const shortBreak = Number(timerForm.shortBreakMinutes)
    const longBreak = Number(timerForm.longBreakMinutes)
    const interval = Number(timerForm.longBreakInterval)

    if (isNaN(work) || work < 1 || work > 180) {
      setSaveError('Pomodoro duration must be between 1 and 180 minutes.')
      return
    }
    if (isNaN(shortBreak) || shortBreak < 1 || shortBreak > 60) {
      setSaveError('Short break must be between 1 and 60 minutes.')
      return
    }
    if (isNaN(longBreak) || longBreak < 1 || longBreak > 60) {
      setSaveError('Long break must be between 1 and 60 minutes.')
      return
    }
    if (isNaN(interval) || interval < 1 || interval > 12) {
      setSaveError('Long break interval must be between 1 and 12 sessions.')
      return
    }

    if (timerForm.notificationsEnabled && notifPermission !== 'granted') {
      await requestNotificationPermission()
    }

    try {
      localStorage.setItem('deepfocus_streak_reminder', String(streakReminder))
    } catch {
      // ignore
    }

    updateSettings({
      ...timerForm,
      workMinutes: work,
      shortBreakMinutes: shortBreak,
      longBreakMinutes: longBreak,
      longBreakInterval: interval,
    })

    setSaveSuccess(true)
    setTimeout(() => setSaveSuccess(false), 3000)
  }

  const handleLogout = async () => {
    setLoggingOut(true)
    try {
      await signOut()
      navigate('/login', { replace: true })
    } catch (err) {
      console.error('[DeepFocus] Error signing out:', err)
      setLoggingOut(false)
    }
  }

  const userInitial = user?.email ? user.email.charAt(0).toUpperCase() : 'S'

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings & Preferences"
        description="Configure your study session durations, appearance, offline sync, and account preferences."
      />

      <div className="space-y-6 max-w-3xl">
        {/* Account & Profile Section */}
        <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 font-bold text-white text-xl shadow-lg shadow-indigo-600/30">
              {userInitial}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-slate-100">
                  {user?.email || 'Authenticated Scholar'}
                </h3>
                <Badge variant="emerald" size="sm" className="hidden sm:inline-flex">
                  <ShieldCheck className="h-3 w-3" /> Active
                </Badge>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {user?.id ? `ID: ${user.id.slice(0, 12)}...` : 'Personal Study Account'}
              </p>
            </div>
          </div>

          <Button
            variant="danger"
            size="sm"
            onClick={handleLogout}
            disabled={loggingOut}
            icon={
              loggingOut ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogOut className="h-4 w-4" />
              )
            }
          >
            {loggingOut ? 'Signing out...' : 'Sign Out'}
          </Button>
        </Card>

        {/* Appearance & Theme Section */}
        <Card className="space-y-4">
          <h3 className="font-semibold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
            {theme === 'dark' ? (
              <Moon className="h-4 w-4 text-indigo-400" />
            ) : (
              <Sun className="h-4 w-4 text-amber-400" />
            )}
            Theme & Appearance
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`flex items-center gap-3.5 p-3.5 rounded-xl border text-left transition cursor-pointer ${
                theme === 'dark'
                  ? 'border-indigo-500/80 bg-indigo-600/15 shadow-sm'
                  : 'border-slate-800 bg-slate-950/40 hover:border-slate-700'
              }`}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-900 border border-slate-800 text-indigo-400">
                <Moon className="h-5 w-5" />
              </div>
              <div>
                <span className="text-sm font-semibold text-white block">Deep Dark Mode</span>
                <span className="text-xs text-slate-400">Low eye strain, midnight slate palette</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`flex items-center gap-3.5 p-3.5 rounded-xl border text-left transition cursor-pointer ${
                theme === 'light'
                  ? 'border-indigo-500/80 bg-indigo-600/15 shadow-sm'
                  : 'border-slate-800 bg-slate-950/40 hover:border-slate-700'
              }`}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-900 border border-slate-800 text-amber-400">
                <Sun className="h-5 w-5" />
              </div>
              <div>
                <span className="text-sm font-semibold text-white block">Crisp Light Mode</span>
                <span className="text-xs text-slate-400">High contrast for brightly lit environments</span>
              </div>
            </button>
          </div>
        </Card>

        {/* PWA & Offline Status */}
        <Card className="space-y-4">
          <h3 className="font-semibold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
            <Smartphone className="h-4 w-4 text-emerald-400" />
            Installable App & Offline Sync
          </h3>

          <div className="rounded-xl border border-slate-800/80 bg-slate-950/40 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-slate-200">Progressive Web App (PWA)</p>
                <p className="text-xs text-slate-400">
                  Service worker enabled with offline app shell caching & queued mutations
                </p>
              </div>
              <Badge variant="emerald" size="sm">
                Ready & Active
              </Badge>
            </div>
            <p className="text-xs text-slate-500">
              Tip: You can install DeepFocus directly to your home screen or desktop via your browser&apos;s install button for a full native standalone experience.
            </p>
          </div>
        </Card>

        {/* Focus Timer Preferences */}
        <form
          key={JSON.stringify(settings)}
          onSubmit={handleSaveTimerPreferences}
          className="space-y-6"
        >
          <Card className="space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-semibold text-white flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-indigo-400" />
                Focus Timer Durations
              </h3>
              <span className="text-xs text-slate-500">Syncs directly with Focus Timer</span>
            </div>

            {saveError && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                <span>{saveError}</span>
              </div>
            )}

            {saveSuccess && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>Timer preferences saved successfully!</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-3">
                <label className="text-xs text-slate-400 block mb-1 font-medium">
                  Pomodoro Work
                </label>
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={timerForm.workMinutes}
                  onChange={(e) =>
                    setTimerForm({ ...timerForm, workMinutes: parseInt(e.target.value) || 0 })
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">Minutes (1 - 180)</span>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-3">
                <label className="text-xs text-slate-400 block mb-1 font-medium">Short Break</label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={timerForm.shortBreakMinutes}
                  onChange={(e) =>
                    setTimerForm({ ...timerForm, shortBreakMinutes: parseInt(e.target.value) || 0 })
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">Minutes (1 - 60)</span>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-3">
                <label className="text-xs text-slate-400 block mb-1 font-medium">Long Break</label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={timerForm.longBreakMinutes}
                  onChange={(e) =>
                    setTimerForm({ ...timerForm, longBreakMinutes: parseInt(e.target.value) || 0 })
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">Minutes (1 - 60)</span>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-3">
                <label className="text-xs text-slate-400 block mb-1 font-medium">Long Break Every</label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={timerForm.longBreakInterval}
                  onChange={(e) =>
                    setTimerForm({ ...timerForm, longBreakInterval: parseInt(e.target.value) || 1 })
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">Pomodoros (1 - 12)</span>
              </div>
            </div>

            {/* Automation Toggles */}
            <div className="space-y-3 pt-2 border-t border-slate-800/80">
              <label className="flex items-center justify-between cursor-pointer py-1">
                <div>
                  <p className="text-sm font-medium text-slate-200">Auto-start Breaks</p>
                  <p className="text-xs text-slate-400">
                    Automatically trigger break timer when focus session finishes
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={timerForm.autoStartBreaks}
                  onChange={(e) =>
                    setTimerForm({ ...timerForm, autoStartBreaks: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-slate-700 bg-slate-900 text-indigo-600 focus:ring-indigo-500"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer py-1">
                <div>
                  <p className="text-sm font-medium text-slate-200">Auto-start Pomodoros</p>
                  <p className="text-xs text-slate-400">
                    Automatically start next focus session when break concludes
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={timerForm.autoStartPomodoros}
                  onChange={(e) =>
                    setTimerForm({ ...timerForm, autoStartPomodoros: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-slate-700 bg-slate-900 text-indigo-600 focus:ring-indigo-500"
                />
              </label>
            </div>
          </Card>

          {/* Notifications & Sound */}
          <Card className="space-y-4">
            <h3 className="font-semibold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
              <Bell className="h-4 w-4 text-indigo-400" />
              Notifications & Sound Alerts
            </h3>

            <div className="space-y-3">
              <label className="flex items-center justify-between cursor-pointer py-1">
                <div>
                  <p className="text-sm font-medium text-slate-200 flex items-center gap-1.5">
                    <Volume2 className="h-4 w-4 text-indigo-400" />
                    Chime Sound Effects
                  </p>
                  <p className="text-xs text-slate-400">
                    Play celebratory chime when sessions finish or breaks conclude
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={timerForm.soundEnabled}
                  onChange={(e) =>
                    setTimerForm({ ...timerForm, soundEnabled: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-slate-700 bg-slate-900 text-indigo-600 focus:ring-indigo-500"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer py-1">
                <div>
                  <p className="text-sm font-medium text-slate-200 flex items-center gap-1.5">
                    <Bell className="h-4 w-4 text-indigo-400" />
                    Desktop Notifications
                  </p>
                  <p className="text-xs text-slate-400">
                    Receive system notifications when working in background tabs
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={timerForm.notificationsEnabled}
                  onChange={(e) =>
                    setTimerForm({ ...timerForm, notificationsEnabled: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-slate-700 bg-slate-900 text-indigo-600 focus:ring-indigo-500"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer py-1">
                <div>
                  <p className="text-sm font-medium text-slate-200">Daily Study Streak Reminder</p>
                  <p className="text-xs text-slate-400">
                    Remind me to study daily to keep my study streak alive
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={streakReminder}
                  onChange={(e) => setStreakReminder(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-700 bg-slate-900 text-indigo-600 focus:ring-indigo-500"
                />
              </label>
            </div>

            <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
              {saveSuccess ? (
                <span className="text-xs text-emerald-400 flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="h-4 w-4" /> Preferences saved!
                </span>
              ) : (
                <span className="text-xs text-slate-500">Unsaved changes will take effect upon clicking Save</span>
              )}

              <Button type="submit" variant="primary" size="sm">
                Save Preferences
              </Button>
            </div>
          </Card>
        </form>

        {/* Workspace Backup & Restore (JSON) */}
        <BackupExportSection />
      </div>
    </div>
  )
}
