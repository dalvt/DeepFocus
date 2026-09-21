import React, { useState } from 'react'
import { X, Bell, BellOff, Volume2, VolumeX, RotateCw, Sparkles } from 'lucide-react'
import { Button } from '@/components/common/Button'
import type { TimerSettings } from '../types'
import {
  getNotificationPermission,
  requestNotificationPermission,
  sendTimerNotification,
} from '../utils/notifications'

interface TimerSettingsModalProps {
  isOpen: boolean
  onClose: () => void
  settings: TimerSettings
  onSave: (newSettings: TimerSettings) => void
}

export const TimerSettingsModal: React.FC<TimerSettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSave,
}) => {
  const [formData, setFormData] = useState<TimerSettings>(settings)
  const [notifStatus, setNotifStatus] = useState(getNotificationPermission())

  if (!isOpen) return null

  const handleRequestNotif = async () => {
    const status = await requestNotificationPermission()
    setNotifStatus(status)
    if (status === 'granted') {
      setFormData((prev) => ({ ...prev, notificationsEnabled: true }))
      sendTimerNotification('DeepFocus Notifications Enabled! 🎉', {
        body: "You'll be notified when study sessions and breaks complete.",
      })
    } else {
      setFormData((prev) => ({ ...prev, notificationsEnabled: false }))
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave({
      ...formData,
      workMinutes: Math.max(1, Math.min(180, Number(formData.workMinutes) || 25)),
      shortBreakMinutes: Math.max(1, Math.min(60, Number(formData.shortBreakMinutes) || 5)),
      longBreakMinutes: Math.max(1, Math.min(90, Number(formData.longBreakMinutes) || 15)),
      longBreakInterval: Math.max(1, Math.min(10, Number(formData.longBreakInterval) || 4)),
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-6">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-indigo-400" />
            Timer Customization
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Tune your Pomodoro intervals, chime sounds, and system alerts.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Interval Lengths */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Focus (min)</label>
              <input
                type="number"
                min="1"
                max="180"
                value={formData.workMinutes}
                onChange={(e) => setFormData({ ...formData, workMinutes: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-center text-sm font-semibold text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Short Break</label>
              <input
                type="number"
                min="1"
                max="60"
                value={formData.shortBreakMinutes}
                onChange={(e) =>
                  setFormData({ ...formData, shortBreakMinutes: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-center text-sm font-semibold text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Long Break</label>
              <input
                type="number"
                min="1"
                max="90"
                value={formData.longBreakMinutes}
                onChange={(e) =>
                  setFormData({ ...formData, longBreakMinutes: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-center text-sm font-semibold text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Long Break Interval */}
          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/50 p-3">
            <div>
              <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <RotateCw className="h-3.5 w-3.5 text-indigo-400" />
                Long Break Cadence
              </div>
              <p className="text-[11px] text-slate-400">
                Trigger long break after every N sessions
              </p>
            </div>
            <div className="flex items-center gap-1">
              {[2, 3, 4, 5].map((cnt) => (
                <button
                  type="button"
                  key={cnt}
                  onClick={() => setFormData({ ...formData, longBreakInterval: cnt })}
                  className={`h-8 w-8 rounded-lg text-xs font-bold transition cursor-pointer ${
                    formData.longBreakInterval === cnt
                      ? 'bg-indigo-600 text-white shadow-md'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {cnt}
                </button>
              ))}
            </div>
          </div>

          {/* Sound toggle */}
          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/50 p-3">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                  formData.soundEnabled
                    ? 'bg-indigo-500/20 text-indigo-400'
                    : 'bg-slate-800 text-slate-500'
                }`}
              >
                {formData.soundEnabled ? (
                  <Volume2 className="h-4 w-4" />
                ) : (
                  <VolumeX className="h-4 w-4" />
                )}
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-200 block">Sound Chime</span>
                <span className="text-[11px] text-slate-400">
                  Pleasant chime when a session or break ends
                </span>
              </div>
            </div>
            <label className="relative inline-flex cursor-pointer items-center">
              <input
                type="checkbox"
                checked={formData.soundEnabled}
                onChange={(e) => setFormData({ ...formData, soundEnabled: e.target.checked })}
                className="peer sr-only"
              />
              <div className="h-5 w-9 rounded-full bg-slate-700 peer-checked:bg-indigo-600 after:absolute after:top-[2px] after:left-[2px] after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-all peer-checked:after:translate-x-full"></div>
            </label>
          </div>

          {/* Desktop Notifications */}
          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/50 p-3">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                  formData.notificationsEnabled && notifStatus === 'granted'
                    ? 'bg-indigo-500/20 text-indigo-400'
                    : 'bg-slate-800 text-slate-500'
                }`}
              >
                {formData.notificationsEnabled && notifStatus === 'granted' ? (
                  <Bell className="h-4 w-4" />
                ) : (
                  <BellOff className="h-4 w-4" />
                )}
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-200 block">
                  Browser Notifications
                </span>
                <span className="text-[11px] text-slate-400">
                  {notifStatus === 'granted'
                    ? 'Permission granted'
                    : notifStatus === 'denied'
                      ? 'Blocked in browser settings'
                      : 'Requires permission prompt'}
                </span>
              </div>
            </div>
            {notifStatus !== 'granted' ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-xs py-1 px-2.5"
                onClick={handleRequestNotif}
              >
                Enable
              </Button>
            ) : (
              <label className="relative inline-flex cursor-pointer items-center">
                <input
                  type="checkbox"
                  checked={formData.notificationsEnabled}
                  onChange={(e) =>
                    setFormData({ ...formData, notificationsEnabled: e.target.checked })
                  }
                  className="peer sr-only"
                />
                <div className="h-5 w-9 rounded-full bg-slate-700 peer-checked:bg-indigo-600 after:absolute after:top-[2px] after:left-[2px] after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-all peer-checked:after:translate-x-full"></div>
              </label>
            )}
          </div>

          {/* Auto-start transitions */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/40 p-2.5 cursor-pointer">
              <span className="text-xs text-slate-300">Auto-start Breaks</span>
              <input
                type="checkbox"
                checked={formData.autoStartBreaks}
                onChange={(e) => setFormData({ ...formData, autoStartBreaks: e.target.checked })}
                className="rounded border-slate-700 bg-slate-800 text-indigo-600 focus:ring-indigo-500"
              />
            </label>

            <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/40 p-2.5 cursor-pointer">
              <span className="text-xs text-slate-300">Auto-start Focus</span>
              <input
                type="checkbox"
                checked={formData.autoStartPomodoros}
                onChange={(e) => setFormData({ ...formData, autoStartPomodoros: e.target.checked })}
                className="rounded border-slate-700 bg-slate-800 text-indigo-600 focus:ring-indigo-500"
              />
            </label>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Save Settings
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
