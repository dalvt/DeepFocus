import React from 'react'
import { Plus, BookOpen, Clock, AlertTriangle, FileText, Brain } from 'lucide-react'
import { isSameDay, isToday } from '../utils/calendarHelpers'
import type { UnifiedCalendarItem } from '../types'

interface MonthViewProps {
  currentDate: Date
  monthDays: Date[]
  items: UnifiedCalendarItem[]
  onSelectDay: (date: Date) => void
  onAddEvent: (date: Date) => void
  onItemClick: (item: UnifiedCalendarItem) => void
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export const MonthView: React.FC<MonthViewProps> = ({
  currentDate,
  monthDays,
  items,
  onSelectDay,
  onAddEvent,
  onItemClick,
}) => {
  const currentMonth = currentDate.getMonth()

  const getItemIcon = (type: UnifiedCalendarItem['itemType']) => {
    switch (type) {
      case 'exam_deadline':
        return <AlertTriangle className="h-2.5 w-2.5 shrink-0" />
      case 'task':
        return <FileText className="h-2.5 w-2.5 shrink-0" />
      case 'recurring_class':
        return <BookOpen className="h-2.5 w-2.5 shrink-0" />
      case 'study_block':
        return <Clock className="h-2.5 w-2.5 shrink-0" />
      case 'review':
        return <Brain className="h-2.5 w-2.5 shrink-0" />
    }
  }

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden shadow-sm">
      {/* Weekday headers */}
      <div className="grid grid-cols-7 border-b border-slate-800 bg-slate-950/80 text-center py-2.5">
        {WEEKDAYS.map((day) => (
          <span key={day} className="text-xs font-bold uppercase tracking-wider text-slate-400">
            {day}
          </span>
        ))}
      </div>

      {/* Calendar days grid */}
      <div className="grid grid-cols-7 auto-rows-fr divide-x divide-y divide-slate-800/80 bg-slate-950/30">
        {monthDays.map((date, idx) => {
          const isCurrentMonth = date.getMonth() === currentMonth
          const today = isToday(date)
          const dayItems = items.filter((item) => isSameDay(item.startTime, date))

          return (
            <div
              key={idx}
              onClick={() => onSelectDay(date)}
              className={`group relative min-h-[105px] sm:min-h-[125px] p-1.5 sm:p-2 transition hover:bg-slate-900/80 cursor-pointer ${
                !isCurrentMonth ? 'opacity-40 bg-slate-950/50' : ''
              }`}
            >
              {/* Day header & + add button */}
              <div className="flex items-center justify-between">
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-lg text-xs font-bold transition ${
                    today
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                      : isCurrentMonth
                        ? 'text-slate-200 group-hover:text-white'
                        : 'text-slate-500'
                  }`}
                >
                  {date.getDate()}
                </span>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    onAddEvent(date)
                  }}
                  className="opacity-0 group-hover:opacity-100 rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white transition"
                  title="Add event on this date"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Day events stack */}
              <div className="mt-1.5 space-y-1 max-h-[85px] overflow-y-auto no-scrollbar">
                {dayItems.slice(0, 3).map((item) => (
                  <div
                    key={item.id}
                    onClick={(e) => {
                      e.stopPropagation()
                      onItemClick(item)
                    }}
                    className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium border truncate transition hover:opacity-80"
                    style={{
                      backgroundColor: `${item.subjectColor}15`,
                      borderColor: `${item.subjectColor}40`,
                      color: item.subjectColor,
                    }}
                    title={`${item.title} (${item.startTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`}
                  >
                    {getItemIcon(item.itemType)}
                    <span className="truncate">{item.title}</span>
                  </div>
                ))}

                {dayItems.length > 3 && (
                  <p className="text-[9px] font-medium text-slate-400 px-1">
                    +{dayItems.length - 3} more
                  </p>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
