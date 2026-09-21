import React, { useState } from 'react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts'
import { Calendar, TrendingUp, Clock } from 'lucide-react'
import { Card } from '@/components/common/Card'
import type { DailyMinutesData } from '../types'

interface WeeklyBarChartProps {
  data: DailyMinutesData[]
  onModeChange?: (mode: 'this_week' | 'last_7_days') => void
  currentMode?: 'this_week' | 'last_7_days'
}

interface CustomTooltipProps {
  active?: boolean
  payload?: Array<{ value: number; payload: DailyMinutesData }>
}

const CustomTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || !payload.length) return null
  const item = payload[0].payload

  return (
    <div className="rounded-xl border border-slate-700/80 bg-slate-900/95 p-3 shadow-2xl backdrop-blur-md">
      <div className="flex items-center gap-1.5 border-b border-slate-800 pb-1.5 text-xs font-semibold text-slate-200">
        <Calendar className="h-3.5 w-3.5 text-indigo-400" />
        {item.dayLabel} ({item.shortDate}) {item.isToday && '• Today'}
      </div>
      <div className="mt-2 space-y-1 text-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-400">Minutes:</span>
          <span className="font-bold text-white">{item.minutes} min</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-400">Hours:</span>
          <span className="font-semibold text-indigo-300">{item.hours}h</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-400">Sessions:</span>
          <span className="text-slate-300">
            {item.sessionCount} {item.sessionCount === 1 ? 'session' : 'sessions'}
          </span>
        </div>
      </div>
    </div>
  )
}

export const WeeklyBarChart: React.FC<WeeklyBarChartProps> = ({
  data,
  onModeChange,
  currentMode = 'this_week',
}) => {
  const [internalMode, setInternalMode] = useState<'this_week' | 'last_7_days'>(currentMode)

  const handleToggle = (m: 'this_week' | 'last_7_days') => {
    setInternalMode(m)
    if (onModeChange) onModeChange(m)
  }

  const activeMode = onModeChange ? currentMode : internalMode

  const totalMinutes = data.reduce((sum, d) => sum + d.minutes, 0)
  const totalHours = Math.round((totalMinutes / 60) * 10) / 10
  const dailyAverageMinutes = Math.round(totalMinutes / Math.max(1, data.length))
  const dailyAverageHours = Math.round((dailyAverageMinutes / 60) * 10) / 10

  // Peak study day
  const peakDay = data.reduce(
    (max, d) => (d.minutes > max.minutes ? d : max),
    data[0] || { minutes: 0, dayLabel: '-' },
  )

  const hasData = totalMinutes > 0

  return (
    <Card className="p-5 border-slate-800 bg-slate-900/60 backdrop-blur-sm">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4 mb-4">
        <div>
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-indigo-400" />
            Weekly Focus Breakdown
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">Minutes studied each day</p>
        </div>

        {/* Mode Toggle */}
        <div className="flex items-center rounded-xl border border-slate-800 bg-slate-950/70 p-1 text-xs">
          <button
            onClick={() => handleToggle('this_week')}
            className={`rounded-lg px-2.5 py-1 font-medium transition cursor-pointer ${
              activeMode === 'this_week'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            This Week (Mon–Sun)
          </button>
          <button
            onClick={() => handleToggle('last_7_days')}
            className={`rounded-lg px-2.5 py-1 font-medium transition cursor-pointer ${
              activeMode === 'last_7_days'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Last 7 Days
          </button>
        </div>
      </div>

      {/* Quick Summary Pill Row */}
      <div className="grid grid-cols-3 gap-2 mb-6">
        <div className="rounded-xl border border-slate-800/80 bg-slate-950/40 p-2.5 text-center">
          <span className="text-[11px] text-slate-400 block">Total Focus</span>
          <span className="text-base font-bold text-white">{totalHours}h</span>
          <span className="text-[10px] text-slate-500 block">({totalMinutes} min)</span>
        </div>
        <div className="rounded-xl border border-slate-800/80 bg-slate-950/40 p-2.5 text-center">
          <span className="text-[11px] text-slate-400 block">Daily Average</span>
          <span className="text-base font-bold text-indigo-400">{dailyAverageHours}h</span>
          <span className="text-[10px] text-slate-500 block">({dailyAverageMinutes} m/day)</span>
        </div>
        <div className="rounded-xl border border-slate-800/80 bg-slate-950/40 p-2.5 text-center">
          <span className="text-[11px] text-slate-400 block">Peak Day</span>
          <span className="text-base font-bold text-emerald-400">
            {peakDay.minutes > 0 ? peakDay.dayLabel : '—'}
          </span>
          <span className="text-[10px] text-slate-500 block">
            {peakDay.minutes > 0 ? `${peakDay.minutes} min` : 'No study yet'}
          </span>
        </div>
      </div>

      {/* Chart Canvas */}
      <div className="h-64 w-full">
        {!hasData ? (
          <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-950/30 text-center p-6">
            <Clock className="h-8 w-8 text-slate-600 mb-2" />
            <p className="text-sm font-medium text-slate-300">
              No study sessions recorded this week
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-xs">
              Complete a focus session with the Timer to visualize your daily focus distribution!
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="barGradientActive" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#818cf8" stopOpacity={1} />
                  <stop offset="100%" stopColor="#4f46e5" stopOpacity={0.8} />
                </linearGradient>
                <linearGradient id="barGradientRegular" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity={0.9} />
                  <stop offset="100%" stopColor="#3730a3" stopOpacity={0.6} />
                </linearGradient>
                <linearGradient id="barGradientToday" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#34d399" stopOpacity={1} />
                  <stop offset="100%" stopColor="#059669" stopOpacity={0.8} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis
                dataKey="dayLabel"
                stroke="#64748b"
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                axisLine={{ stroke: '#334155' }}
                tickLine={false}
              />
              <YAxis
                stroke="#64748b"
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(val) => `${val}m`}
              />
              <Tooltip
                content={<CustomTooltip />}
                cursor={{ fill: 'rgba(255, 255, 255, 0.04)', radius: 8 }}
              />
              <Bar dataKey="minutes" radius={[6, 6, 0, 0]} maxBarSize={48}>
                {data.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={
                      entry.isToday
                        ? 'url(#barGradientToday)'
                        : entry.minutes > 0
                          ? 'url(#barGradientActive)'
                          : 'rgba(30, 41, 59, 0.5)'
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  )
}
