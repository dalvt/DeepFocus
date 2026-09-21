import React, { useState } from 'react'
import { Flame, CalendarCheck } from 'lucide-react'
import { Card } from '@/components/common/Card'
import type { HeatmapDayData } from '../types'

interface StudyConsistencyHeatmapProps {
  days: HeatmapDayData[]
}

export const StudyConsistencyHeatmap: React.FC<StudyConsistencyHeatmapProps> = ({ days }) => {
  const [hoveredDay, setHoveredDay] = useState<HeatmapDayData | null>(null)

  // Chunk days into columns of 7 (each column is a week from Sun to Sat)
  const weeks: HeatmapDayData[][] = []
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7))
  }

  // Calculate month labels and their week column indexes
  const monthLabels: Array<{ name: string; colIndex: number }> = []
  let lastMonth = -1

  weeks.forEach((week, colIdx) => {
    // Look at first day or middle day of week
    const firstDay = week[0]?.date
    if (firstDay) {
      const m = firstDay.getMonth()
      if (m !== lastMonth) {
        monthLabels.push({
          name: firstDay.toLocaleDateString('default', { month: 'short' }),
          colIndex: colIdx,
        })
        lastMonth = m
      }
    }
  })

  // Summary statistics
  const activeDaysCount = days.filter((d) => d.minutes > 0).length
  const totalDays = days.length
  const consistencyPercent = totalDays > 0 ? Math.round((activeDaysCount / totalDays) * 100) : 0
  const totalMinutes = days.reduce((sum, d) => sum + d.minutes, 0)
  const totalHours = Math.round((totalMinutes / 60) * 10) / 10

  const getCellClasses = (level: number) => {
    switch (level) {
      case 1:
        return 'bg-indigo-950/90 border-indigo-800/60 hover:border-indigo-400'
      case 2:
        return 'bg-indigo-700 border-indigo-600/70 hover:border-indigo-300'
      case 3:
        return 'bg-indigo-500 border-indigo-400/80 hover:border-indigo-200'
      case 4:
        return 'bg-emerald-400 border-emerald-300 shadow-sm shadow-emerald-400/30 hover:border-white'
      default:
        return 'bg-slate-900 border-slate-800/80 hover:border-slate-600'
    }
  }

  return (
    <Card className="p-5 border-slate-800 bg-slate-900/60 backdrop-blur-sm">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4 mb-4">
        <div>
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <CalendarCheck className="h-4 w-4 text-indigo-400" />
            Study Consistency Heatmap
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Daily focus activity over the last ~4 months ({totalDays} days)
          </p>
        </div>

        {/* Consistency Stats */}
        <div className="flex items-center gap-2 text-xs">
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-1.5">
            <Flame className="h-3.5 w-3.5 text-amber-400" />
            <span className="text-slate-400">Consistency:</span>
            <span className="font-bold text-white">
              {activeDaysCount} of {totalDays} days ({consistencyPercent}%)
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-1.5">
            <span className="text-slate-400">Total:</span>
            <span className="font-bold text-indigo-300">{totalHours}h</span>
          </div>
        </div>
      </div>

      {/* Heatmap Grid Container with horizontal scroll for smaller displays */}
      <div className="overflow-x-auto pb-2">
        <div className="min-w-[650px] select-none">
          {/* Month labels row */}
          <div className="flex pl-8 mb-1.5 text-[10px] text-slate-400 font-medium">
            {weeks.map((_, colIdx) => {
              const labelObj = monthLabels.find((m) => m.colIndex === colIdx)
              return (
                <div key={colIdx} className="w-3.5 mr-1 text-center shrink-0">
                  {labelObj ? labelObj.name : ''}
                </div>
              )
            })}
          </div>

          {/* Grid Rows (Days Sun-Sat) */}
          <div className="flex gap-2">
            {/* Day of week labels */}
            <div className="flex flex-col justify-between text-[9px] text-slate-500 font-mono w-6 py-0.5 shrink-0">
              <span className="h-3.5 leading-[14px]">Sun</span>
              <span className="h-3.5 leading-[14px]">Mon</span>
              <span className="h-3.5 leading-[14px]">Tue</span>
              <span className="h-3.5 leading-[14px]">Wed</span>
              <span className="h-3.5 leading-[14px]">Thu</span>
              <span className="h-3.5 leading-[14px]">Fri</span>
              <span className="h-3.5 leading-[14px]">Sat</span>
            </div>

            {/* Weeks columns */}
            <div className="flex gap-1">
              {weeks.map((week, colIdx) => (
                <div key={colIdx} className="flex flex-col gap-1 shrink-0">
                  {week.map((day) => (
                    <div
                      key={day.dateKey}
                      onMouseEnter={() => setHoveredDay(day)}
                      onMouseLeave={() => setHoveredDay(null)}
                      className={`h-3.5 w-3.5 rounded-sm border transition-all duration-150 cursor-pointer ${getCellClasses(
                        day.level,
                      )}`}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Footer: Dynamic Tooltip & Intensity Legend */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-3 text-xs">
        {/* Dynamic Tooltip Bar */}
        <div className="text-slate-300 min-h-[20px] text-[11px] font-mono">
          {hoveredDay ? (
            <span>
              <strong className="text-white">{hoveredDay.formattedDate}</strong>:{' '}
              {hoveredDay.minutes} min studied ({hoveredDay.sessionCount}{' '}
              {hoveredDay.sessionCount === 1 ? 'session' : 'sessions'})
            </span>
          ) : (
            <span className="text-slate-500">Hover over any square to see session details</span>
          )}
        </div>

        {/* Legend */}
        <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
          <span>Less</span>
          <div className="h-3 w-3 rounded-sm border border-slate-800 bg-slate-900" title="0 min" />
          <div
            className="h-3 w-3 rounded-sm border border-indigo-800/60 bg-indigo-950/90"
            title="1-29 min"
          />
          <div
            className="h-3 w-3 rounded-sm border border-indigo-600/70 bg-indigo-700"
            title="30-59 min"
          />
          <div
            className="h-3 w-3 rounded-sm border border-indigo-400/80 bg-indigo-500"
            title="60-119 min"
          />
          <div
            className="h-3 w-3 rounded-sm border border-emerald-300 bg-emerald-400 shadow-sm shadow-emerald-400/30"
            title="120+ min"
          />
          <span>More</span>
        </div>
      </div>
    </Card>
  )
}
