import React, { useState } from 'react'
import { X, CalendarClock, Plus, Trash2, BookOpen, Clock } from 'lucide-react'
import { Button } from '@/components/common/Button'
import type { SubjectWithStats } from '@/features/subjects/types'
import type { RecurringEventWithSubject } from '../types'
import {
  useCreateRecurringEventMutation,
  useDeleteRecurringEventMutation,
} from '../api/useCalendarData'

interface RecurringEventsModalProps {
  isOpen: boolean
  onClose: () => void
  subjects: SubjectWithStats[]
  recurringEvents: RecurringEventWithSubject[]
}

const DAYS_OF_WEEK = [
  { id: 1, label: 'Mon', full: 'Monday' },
  { id: 2, label: 'Tue', full: 'Tuesday' },
  { id: 3, label: 'Wed', full: 'Wednesday' },
  { id: 4, label: 'Thu', full: 'Thursday' },
  { id: 5, label: 'Fri', full: 'Friday' },
  { id: 6, label: 'Sat', full: 'Saturday' },
  { id: 0, label: 'Sun', full: 'Sunday' },
]

export const RecurringEventsModal: React.FC<RecurringEventsModalProps> = ({
  isOpen,
  onClose,
  subjects,
  recurringEvents,
}) => {
  const createMutation = useCreateRecurringEventMutation()
  const deleteMutation = useDeleteRecurringEventMutation()

  // Form state
  const [subjectId, setSubjectId] = useState<string>(subjects[0]?.id || '')
  const [title, setTitle] = useState('Lecture')
  const [selectedDays, setSelectedDays] = useState<number[]>([1, 3]) // Mon, Wed default
  const [startTime, setStartTime] = useState('10:00')
  const [endTime, setEndTime] = useState('11:30')
  const [isAdding, setIsAdding] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  if (!isOpen) return null

  const toggleDay = (dayId: number) => {
    if (selectedDays.includes(dayId)) {
      if (selectedDays.length > 1) {
        setSelectedDays(selectedDays.filter((d) => d !== dayId))
      }
    } else {
      setSelectedDays([...selectedDays, dayId])
    }
  }

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    if (!subjectId) {
      setFormError('Please select a subject.')
      return
    }
    if (!title.trim()) {
      setFormError('Please enter a class title.')
      return
    }
    if (startTime >= endTime) {
      setFormError('End time must be after start time.')
      return
    }
    if (selectedDays.length === 0) {
      setFormError('Please select at least one day.')
      return
    }

    try {
      // Create a recurring event for each selected day
      for (const day of selectedDays) {
        await createMutation.mutateAsync({
          subject_id: subjectId,
          title: title.trim(),
          day_of_week: day,
          start_time: startTime,
          end_time: endTime,
        })
      }

      setIsAdding(false)
      setTitle('Lecture')
    } catch (err) {
      console.error(err)
      setFormError('Failed to save recurring class schedule.')
    }
  }

  const handleDelete = async (id: string) => {
    if (window.confirm('Delete this weekly class from your recurring calendar?')) {
      await deleteMutation.mutateAsync(id)
    }
  }

  // Group recurring events by day
  const eventsByDay: Record<number, RecurringEventWithSubject[]> = {}
  DAYS_OF_WEEK.forEach((d) => {
    eventsByDay[d.id] = recurringEvents.filter((ev) => ev.day_of_week === d.id)
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-800 p-5 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400 border border-indigo-500/20">
              <CalendarClock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Manage Recurring Classes</h2>
              <p className="text-xs text-slate-400">
                Define weekly lectures & labs that auto-populate every calendar view
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Add New Class Form Toggle / Section */}
          {!isAdding ? (
            <div className="flex items-center justify-between rounded-xl border border-dashed border-slate-800 bg-slate-950/40 p-3.5">
              <div className="text-xs text-slate-300">
                Have weekly lectures, lab sections, or seminars?
              </div>
              <Button
                variant="primary"
                size="sm"
                icon={<Plus className="h-3.5 w-3.5" />}
                onClick={() => setIsAdding(true)}
                disabled={subjects.length === 0}
                className="text-xs"
              >
                Add Recurring Class
              </Button>
            </div>
          ) : (
            <form
              onSubmit={handleAddSubmit}
              className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-4 animate-in fade-in duration-150"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                  <CalendarClock className="h-3.5 w-3.5 text-indigo-400" />
                  New Recurring Class Schedule
                </span>
                <button
                  type="button"
                  onClick={() => setIsAdding(false)}
                  className="text-slate-400 hover:text-white text-xs cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              {formError && (
                <div className="rounded-lg bg-rose-500/10 border border-rose-500/20 p-2 text-xs text-rose-300">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Subject */}
                <div>
                  <label className="text-xs font-medium text-slate-300 mb-1 flex items-center gap-1">
                    <BookOpen className="h-3 w-3 text-indigo-400" /> Subject
                  </label>
                  <select
                    value={subjectId}
                    onChange={(e) => setSubjectId(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                  >
                    {subjects.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Title */}
                <div>
                  <label className="text-xs font-medium text-slate-300 mb-1 block">
                    Class Title
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Lecture, Lab, Discussion"
                    className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Days of Week Multi-select */}
              <div>
                <label className="text-xs font-medium text-slate-300 mb-1.5 block">
                  Repeats on Days
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {DAYS_OF_WEEK.map((d) => {
                    const isSelected = selectedDays.includes(d.id)
                    return (
                      <button
                        type="button"
                        key={d.id}
                        onClick={() => toggleDay(d.id)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                          isSelected
                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                            : 'bg-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {d.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Time Range */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-300 mb-1 flex items-center gap-1">
                    <Clock className="h-3 w-3 text-indigo-400" /> Start Time
                  </label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-300 mb-1 flex items-center gap-1">
                    <Clock className="h-3 w-3 text-indigo-400" /> End Time
                  </label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsAdding(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={createMutation.isPending}
                >
                  {createMutation.isPending ? 'Saving...' : 'Add Class Schedule'}
                </Button>
              </div>
            </form>
          )}

          {/* Existing Recurring Events List Grouped by Day */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
              Current Weekly Schedule ({recurringEvents.length} active classes)
            </h3>

            {recurringEvents.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500 rounded-xl border border-slate-800 bg-slate-950/20">
                No recurring classes defined yet. Add your weekly lectures or labs above!
              </div>
            ) : (
              <div className="space-y-3">
                {DAYS_OF_WEEK.map((day) => {
                  const dayEvents = eventsByDay[day.id] || []
                  if (dayEvents.length === 0) return null

                  return (
                    <div
                      key={day.id}
                      className="rounded-xl border border-slate-800 bg-slate-950/40 p-3 space-y-2"
                    >
                      <span className="text-xs font-bold text-indigo-400 block">{day.full}</span>

                      <div className="space-y-1.5">
                        {dayEvents.map((ev) => (
                          <div
                            key={ev.id}
                            className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-slate-900/80 p-2 text-xs"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className="h-2.5 w-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: ev.subject?.color || '#6366f1' }}
                              />
                              <span className="font-semibold text-white truncate">{ev.title}</span>
                              <span className="text-slate-400 text-[11px] truncate">
                                ({ev.subject?.name || 'Subject'})
                              </span>
                            </div>

                            <div className="flex items-center gap-3 shrink-0">
                              <span className="font-mono text-[11px] text-indigo-300 bg-indigo-500/10 px-2 py-0.5 rounded">
                                {ev.start_time.slice(0, 5)} - {ev.end_time.slice(0, 5)}
                              </span>

                              <button
                                onClick={() => handleDelete(ev.id)}
                                disabled={deleteMutation.isPending}
                                className="text-slate-500 hover:text-rose-400 p-1 rounded transition cursor-pointer"
                                title="Delete recurring class"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="border-t border-slate-800 p-4 flex justify-end shrink-0">
          <Button variant="outline" size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </div>
  )
}
