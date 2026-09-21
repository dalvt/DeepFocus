import React, { useState } from 'react'
import { Plus, Clock, BookOpen, AlertTriangle, FileText, Brain } from 'lucide-react'
import { isSameDay, isToday } from '../utils/calendarHelpers'
import type { UnifiedCalendarItem } from '../types'

interface WeekViewProps {
  weekDates: Date[]
  items: UnifiedCalendarItem[]
  onAddSlot: (date: Date, hour: number) => void
  onItemClick: (item: UnifiedCalendarItem) => void
  onRescheduleStudyBlock?: (blockId: string, newStart: Date, newEnd: Date) => void
}

const HOURS = Array.from({ length: 16 }, (_, i) => i + 7) // 7 AM to 10 PM (22:00)

export const WeekView: React.FC<WeekViewProps> = ({
  weekDates,
  items,
  onAddSlot,
  onItemClick,
  onRescheduleStudyBlock,
}) => {
  const [dragOverKey, setDragOverKey] = useState<string | null>(null)

  const handleDragStart = (e: React.DragEvent, item: UnifiedCalendarItem) => {
    if (item.itemType !== 'study_block' || !item.rawStudyBlock) return
    e.dataTransfer.setData('text/plain', item.rawStudyBlock.id)
    const duration = item.endTime.getTime() - item.startTime.getTime()
    e.dataTransfer.setData('durationMs', String(duration))
  }

  const handleDragEnd = () => {
    setDragOverKey(null)
  }

  const handleDropOnSlot = (e: React.DragEvent, date: Date, hour: number) => {
    e.preventDefault()
    setDragOverKey(null)

    const blockId = e.dataTransfer.getData('text/plain')
    const durationMsStr = e.dataTransfer.getData('durationMs')
    const durationMs = durationMsStr ? Number(durationMsStr) : 60 * 60 * 1000

    if (!blockId || !onRescheduleStudyBlock) return

    const newStart = new Date(date)
    newStart.setHours(hour, 0, 0, 0)
    const newEnd = new Date(newStart.getTime() + durationMs)

    onRescheduleStudyBlock(blockId, newStart, newEnd)
  }

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden shadow-sm">
      {/* Week column headers */}
      <div className="grid grid-cols-8 border-b border-slate-800 bg-slate-950/90 text-center py-2.5">
        <div className="text-xs font-semibold text-slate-500 py-1">Time</div>
        {weekDates.map((date) => {
          const today = isToday(date)
          return (
            <div key={date.toISOString()} className="flex flex-col items-center">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {date.toLocaleDateString([], { weekday: 'short' })}
              </span>
              <span
                className={`mt-0.5 inline-flex h-6 w-6 items-center justify-center rounded-lg text-xs font-bold ${
                  today
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                    : 'text-slate-200'
                }`}
              >
                {date.getDate()}
              </span>
            </div>
          )
        })}
      </div>

      {/* Hourly Grid */}
      <div className="divide-y divide-slate-800/60 max-h-[680px] overflow-y-auto">
        {HOURS.map((hour) => {
          const hourLabel = hour === 12 ? '12 PM' : hour > 12 ? `${hour - 12} PM` : `${hour} AM`

          return (
            <div key={hour} className="grid grid-cols-8 min-h-[58px]">
              {/* Hour gutter */}
              <div className="border-r border-slate-800/80 pr-2 pt-1 text-right text-[11px] font-medium text-slate-500 select-none">
                {hourLabel}
              </div>

              {/* Day cells for this hour */}
              {weekDates.map((date) => {
                const cellKey = `${date.toISOString().slice(0, 10)}-${hour}`
                const isDragOver = dragOverKey === cellKey

                // Items starting in this specific hour on this day
                const slotItems = items.filter(
                  (item) => isSameDay(item.startTime, date) && item.startTime.getHours() === hour,
                )

                return (
                  <div
                    key={cellKey}
                    onDragOver={(e) => {
                      e.preventDefault()
                      setDragOverKey(cellKey)
                    }}
                    onDragLeave={() => setDragOverKey(null)}
                    onDrop={(e) => handleDropOnSlot(e, date, hour)}
                    onClick={() => onAddSlot(date, hour)}
                    className={`group relative border-r border-slate-800/60 p-1 transition cursor-pointer ${
                      isDragOver
                        ? 'bg-indigo-500/20 ring-1 ring-indigo-400/50'
                        : 'hover:bg-slate-900/60'
                    }`}
                  >
                    {/* Items rendering */}
                    <div className="space-y-1">
                      {slotItems.map((item) => {
                        const isDraggable = item.itemType === 'study_block'
                        return (
                          <div
                            key={item.id}
                            draggable={isDraggable}
                            onDragStart={(e) => handleDragStart(e, item)}
                            onDragEnd={handleDragEnd}
                            onClick={(e) => {
                              e.stopPropagation()
                              onItemClick(item)
                            }}
                            className={`rounded-lg p-1.5 text-[11px] font-medium border shadow-xs transition ${
                              isDraggable
                                ? 'cursor-grab active:cursor-grabbing hover:scale-[1.01]'
                                : 'cursor-pointer'
                            }`}
                            style={{
                              backgroundColor: `${item.subjectColor}20`,
                              borderColor: `${item.subjectColor}60`,
                              color: item.subjectColor,
                            }}
                            title={`${item.title} (${item.startTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - ${item.endTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}) ${isDraggable ? '• Drag to reschedule' : ''}`}
                          >
                            <div className="flex items-center gap-1 font-semibold truncate text-[10px]">
                              {item.itemType === 'study_block' && (
                                <Clock className="h-2.5 w-2.5 shrink-0" />
                              )}
                              {item.itemType === 'recurring_class' && (
                                <BookOpen className="h-2.5 w-2.5 shrink-0" />
                              )}
                              {item.itemType === 'exam_deadline' && (
                                <AlertTriangle className="h-2.5 w-2.5 shrink-0 text-rose-400" />
                              )}
                              {item.itemType === 'task' && (
                                <FileText className="h-2.5 w-2.5 shrink-0" />
                              )}
                              {item.itemType === 'review' && (
                                <Brain className="h-2.5 w-2.5 shrink-0" />
                              )}
                              <span className="truncate">{item.title}</span>
                            </div>
                            <div className="text-[9px] text-slate-400 mt-0.5 truncate">
                              {item.startTime.toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </div>
                          </div>
                        )
                      })}
                    </div>

                    {/* Quick + prompt on hover when empty */}
                    {slotItems.length === 0 && (
                      <span className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 text-slate-500 transition">
                        <Plus className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>
    </div>
  )
}
