import React from 'react'
import { Plus, Clock, BookOpen, AlertTriangle, FileText, Brain } from 'lucide-react'
import { isSameDay, isToday } from '../utils/calendarHelpers'
import { Badge } from '@/components/common/Badge'
import type { UnifiedCalendarItem } from '../types'

interface DayViewProps {
  currentDate: Date
  items: UnifiedCalendarItem[]
  onAddSlot: (date: Date, hour: number) => void
  onItemClick: (item: UnifiedCalendarItem) => void
  onRescheduleStudyBlock?: (blockId: string, newStart: Date, newEnd: Date) => void
}

const HOURS = Array.from({ length: 16 }, (_, i) => i + 7) // 7 AM to 10 PM

export const DayView: React.FC<DayViewProps> = ({
  currentDate,
  items,
  onAddSlot,
  onItemClick,
  onRescheduleStudyBlock,
}) => {
  const dayItems = items.filter((item) => isSameDay(item.startTime, currentDate))
  const today = isToday(currentDate)

  const handleDragStart = (e: React.DragEvent, item: UnifiedCalendarItem) => {
    if (item.itemType !== 'study_block' || !item.rawStudyBlock) return
    e.dataTransfer.setData('text/plain', item.rawStudyBlock.id)
    const duration = item.endTime.getTime() - item.startTime.getTime()
    e.dataTransfer.setData('durationMs', String(duration))
  }

  const handleDropOnHour = (e: React.DragEvent, hour: number) => {
    e.preventDefault()
    const blockId = e.dataTransfer.getData('text/plain')
    const durationMsStr = e.dataTransfer.getData('durationMs')
    const durationMs = durationMsStr ? Number(durationMsStr) : 60 * 60 * 1000

    if (!blockId || !onRescheduleStudyBlock) return

    const newStart = new Date(currentDate)
    newStart.setHours(hour, 0, 0, 0)
    const newEnd = new Date(newStart.getTime() + durationMs)

    onRescheduleStudyBlock(blockId, newStart, newEnd)
  }

  return (
    <div className="space-y-4">
      {/* Day Overview Banner */}
      <div className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-12 w-12 flex-col items-center justify-center rounded-xl font-bold shadow-md ${
              today
                ? 'bg-indigo-600 text-white shadow-indigo-600/30'
                : 'bg-slate-800 text-slate-200'
            }`}
          >
            <span className="text-[10px] uppercase">
              {currentDate.toLocaleDateString([], { weekday: 'short' })}
            </span>
            <span className="text-lg leading-tight">{currentDate.getDate()}</span>
          </div>

          <div>
            <h3 className="font-bold text-slate-100 text-base">
              {currentDate.toLocaleDateString(undefined, {
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}
            </h3>
            <p className="text-xs text-slate-400">
              {dayItems.length} {dayItems.length === 1 ? 'event' : 'events & blocks'} planned
            </p>
          </div>
        </div>

        <button
          onClick={() => onAddSlot(currentDate, new Date().getHours())}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500 transition cursor-pointer"
        >
          <Plus className="h-4 w-4" /> Schedule
        </button>
      </div>

      {/* Hourly Timeline */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 divide-y divide-slate-800/70 overflow-hidden shadow-sm">
        {HOURS.map((hour) => {
          const hourLabel =
            hour === 12 ? '12:00 PM' : hour > 12 ? `${hour - 12}:00 PM` : `${hour}:00 AM`

          const slotItems = dayItems.filter((item) => item.startTime.getHours() === hour)

          return (
            <div
              key={hour}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => handleDropOnHour(e, hour)}
              className="flex min-h-[72px] transition hover:bg-slate-900/80 group"
            >
              {/* Hour Column */}
              <div className="w-20 sm:w-24 shrink-0 border-r border-slate-800/80 p-2 text-right text-xs font-semibold text-slate-500 select-none">
                {hourLabel}
              </div>

              {/* Slot Area */}
              <div
                onClick={() => onAddSlot(currentDate, hour)}
                className="flex-1 p-2 space-y-2 cursor-pointer relative"
              >
                {slotItems.map((item) => {
                  const isStudyBlock = item.itemType === 'study_block'
                  const durationMinutes = Math.round(
                    (item.endTime.getTime() - item.startTime.getTime()) / (1000 * 60),
                  )

                  return (
                    <div
                      key={item.id}
                      draggable={isStudyBlock}
                      onDragStart={(e) => handleDragStart(e, item)}
                      onClick={(e) => {
                        e.stopPropagation()
                        onItemClick(item)
                      }}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl p-3 border shadow-sm transition ${
                        isStudyBlock
                          ? 'cursor-grab active:cursor-grabbing hover:scale-[1.005]'
                          : 'cursor-pointer hover:bg-slate-850'
                      }`}
                      style={{
                        backgroundColor: `${item.subjectColor}15`,
                        borderColor: `${item.subjectColor}45`,
                      }}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white"
                          style={{
                            backgroundColor: `${item.subjectColor}30`,
                            color: item.subjectColor,
                          }}
                        >
                          {item.itemType === 'study_block' && <Clock className="h-4 w-4" />}
                          {item.itemType === 'recurring_class' && <BookOpen className="h-4 w-4" />}
                          {item.itemType === 'exam_deadline' && (
                            <AlertTriangle className="h-4 w-4 text-rose-400" />
                          )}
                          {item.itemType === 'task' && <FileText className="h-4 w-4" />}
                          {item.itemType === 'review' && <Brain className="h-4 w-4" />}
                        </span>

                        <div className="truncate">
                          <h4
                            className="font-bold text-sm truncate"
                            style={{ color: item.subjectColor }}
                          >
                            {item.title}
                          </h4>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {item.subjectName} •{' '}
                            {item.startTime.toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}{' '}
                            -{' '}
                            {item.endTime.toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}{' '}
                            ({durationMinutes}m)
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                        {item.priority && (
                          <Badge
                            variant={
                              item.priority === 'high'
                                ? 'rose'
                                : item.priority === 'med'
                                  ? 'amber'
                                  : 'slate'
                            }
                            size="sm"
                          >
                            {item.priority}
                          </Badge>
                        )}
                        {item.studyBlockType && (
                          <Badge variant="indigo" size="sm">
                            {item.studyBlockType}
                          </Badge>
                        )}
                      </div>
                    </div>
                  )
                })}

                {slotItems.length === 0 && (
                  <div className="h-full flex items-center text-xs text-slate-600 opacity-0 group-hover:opacity-100 transition pl-2">
                    + Click to add study block or task
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
