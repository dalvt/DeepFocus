import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, Sparkles, LogOut, Loader2, ShieldCheck, Sun, Moon, Smartphone } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Card } from '@/components/common/Card'
import { Button } from '@/components/common/Button'
import { Badge } from '@/components/common/Badge'
import { useAuth } from '@/features/auth'
import { useTheme } from '@/context/ThemeContext'
import { BackupExportSection } from '../components/BackupExportSection'

export const SettingsPage: React.FC = () => {
  const { user, signOut } = useAuth()
  const { theme, setTheme } = useTheme()
  const navigate = useNavigate()
  const [loggingOut, setLoggingOut] = useState(false)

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
        <Card className="space-y-4">
          <h3 className="font-semibold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
            <Sparkles className="h-4 w-4 text-indigo-400" />
            Timer Configuration
          </h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-3">
              <label className="text-xs text-slate-400 block mb-1">Pomodoro Duration</label>
              <input
                type="number"
                defaultValue={25}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">Minutes</span>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-3">
              <label className="text-xs text-slate-400 block mb-1">Short Break</label>
              <input
                type="number"
                defaultValue={5}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">Minutes</span>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-3">
              <label className="text-xs text-slate-400 block mb-1">Long Break</label>
              <input
                type="number"
                defaultValue={15}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">Minutes</span>
            </div>
          </div>
        </Card>

        {/* Notifications & Sound */}
        <Card className="space-y-4">
          <h3 className="font-semibold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
            <Bell className="h-4 w-4 text-indigo-400" />
            Notifications & Ambient Sound
          </h3>

          <div className="space-y-3">
            <label className="flex items-center justify-between cursor-pointer py-1">
              <div>
                <p className="text-sm font-medium text-slate-200">Session Completion Sound</p>
                <p className="text-xs text-slate-400">
                  Play Tibetan singing bowl chime when timer ends
                </p>
              </div>
              <input
                type="checkbox"
                defaultChecked
                className="h-4 w-4 rounded border-slate-700 bg-slate-900 text-indigo-600 focus:ring-indigo-500"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer py-1">
              <div>
                <p className="text-sm font-medium text-slate-200">Daily Study Streak Reminder</p>
                <p className="text-xs text-slate-400">
                  Get notified at 7:00 PM if target isn't met
                </p>
              </div>
              <input
                type="checkbox"
                defaultChecked
                className="h-4 w-4 rounded border-slate-700 bg-slate-900 text-indigo-600 focus:ring-indigo-500"
              />
            </label>
          </div>

          <div className="pt-4 border-t border-slate-800 flex justify-end">
            <Button variant="primary" size="sm">
              Save Preferences
            </Button>
          </div>
        </Card>

        {/* Workspace Backup & Restore (JSON) */}
        <BackupExportSection />
      </div>
    </div>
  )
}
