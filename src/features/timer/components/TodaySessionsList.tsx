import React from 'react'
import { Clock, CheckSquare, Trash2, Calendar, Flame, Sparkles } from 'lucide-react'
import { Card } from '@/components/common/Card'
import { Badge } from '@/components/common/Badge'
import type { StudySessionWithDetails } from '../types'
import { useDeleteStudySessionMutation } from '../api/useTimerData'

interface TodaySessionsListProps {
  sessions: StudySessionWithDetails[]
  isLoading?: boolean
}

export const TodaySessionsList: React.FC<TodaySessionsListProps> = ({
  sessions,
  isLoading = false,
}) => {
  const deleteMutation = useDeleteStudySessionMutation()

  const totalMinutes = sessions.reduce((acc, s) => acc + (s.duration_minutes || 0), 0)
  const totalHours = Math.floor(totalMinutes / 60)
  const remMinutes = totalMinutes % 60
  const formattedDuration =
    totalHours > 0 ? `${totalHours}h ${remMinutes > 0 ? `${remMinutes}m` : ''}` : `${totalMinutes}m`

  const formatSessionTime = (isoString: string) => {
    try {
      const date = new Date(isoString)
      return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    } catch {
      return ''
    }
  }

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (window.confirm('Delete this logged study session?')) {
      deleteMutation.mutate(id)
    }
  }

  return (
    <Card className="p-5 border-slate-800 bg-slate-900/60 backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400">
            <Flame className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Today's Completed Sessions</h3>
            <p className="text-xs text-slate-400">Recorded focus time for your streak</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="indigo" size="md">
            {sessions.length} {sessions.length === 1 ? 'session' : 'sessions'}
          </Badge>
          <Badge variant="emerald" size="md">
            {formattedDuration} total
          </Badge>
        </div>
      </div>

      {isLoading ? (
        <div className="py-8 text-center text-xs text-slate-500 animate-pulse">
          Loading today's sessions...
        </div>
      ) : sessions.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-center px-4 rounded-xl border border-dashed border-slate-800 bg-slate-950/40">
          <Clock className="h-8 w-8 text-slate-600 mb-2" />
          <p className="text-sm font-medium text-slate-300">
            No focus sessions completed today yet
          </p>
          <p className="text-xs text-slate-500 mt-1 max-w-xs">
            Start a Pomodoro interval or run the manual stopwatch to record your first session!
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {sessions.map((session) => {
            const subjectColor = session.subject?.color || '#6366f1'
            const subjectName = session.subject?.name || 'General Study'
            const linkedTaskTitle = session.study_block?.task?.title
            const isPomodoro = session.study_block?.type === 'pomodoro'

            return (
              <div
                key={session.id}
                className="group flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-slate-950/40 p-3 hover:border-slate-700/80 transition"
              >
                {/* Subject & Task */}
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="h-3 w-3 rounded-full shrink-0 shadow-sm"
                    style={{ backgroundColor: subjectColor }}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-white truncate">
                        {subjectName}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">
                        {formatSessionTime(session.started_at)}
                      </span>
                    </div>

                    {linkedTaskTitle && (
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
                        <CheckSquare className="h-3 w-3 text-indigo-400 shrink-0" />
                        <span className="truncate">{linkedTaskTitle}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Duration, Mode & Actions */}
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-800/90 px-2.5 py-1 text-xs font-semibold text-slate-200">
                    {session.duration_minutes} min
                  </span>

                  <span className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900/90 px-2 py-1 text-[11px] text-slate-400">
                    {isPomodoro ? (
                      <>
                        <Sparkles className="h-3 w-3 text-indigo-400" />
                        Pomodoro
                      </>
                    ) : (
                      <>
                        <Calendar className="h-3 w-3 text-cyan-400" />
                        Manual
                      </>
                    )}
                  </span>

                  <button
                    onClick={(e) => handleDelete(session.id, e)}
                    disabled={deleteMutation.isPending}
                    className="opacity-60 group-hover:opacity-100 p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition cursor-pointer"
                    title="Delete session"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </Card>
  )
}
