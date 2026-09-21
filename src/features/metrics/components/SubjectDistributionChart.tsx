import React from 'react'
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts'
import { PieChart as PieIcon, Award } from 'lucide-react'
import { Card } from '@/components/common/Card'
import type { SubjectDistributionData, TimeframeOption } from '../types'

interface SubjectDistributionChartProps {
  data: SubjectDistributionData[]
  timeframe: TimeframeOption
  onTimeframeChange: (tf: TimeframeOption) => void
}

interface CustomTooltipProps {
  active?: boolean
  payload?: Array<{ payload: SubjectDistributionData }>
}

const CustomTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || !payload.length) return null
  const item = payload[0].payload

  return (
    <div className="rounded-xl border border-slate-700/80 bg-slate-900/95 p-3 shadow-2xl backdrop-blur-md">
      <div className="flex items-center gap-2 border-b border-slate-800 pb-1.5 text-xs font-semibold text-white">
        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
        {item.name}
      </div>
      <div className="mt-2 space-y-1 text-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-400">Time:</span>
          <span className="font-bold text-white">
            {item.hours}h ({item.minutes}m)
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-400">Share:</span>
          <span className="font-semibold text-indigo-300">{item.percentage}%</span>
        </div>
      </div>
    </div>
  )
}

export const SubjectDistributionChart: React.FC<SubjectDistributionChartProps> = ({
  data,
  timeframe,
  onTimeframeChange,
}) => {
  const totalMinutes = data.reduce((sum, d) => sum + d.minutes, 0)
  const totalHours = Math.round((totalMinutes / 60) * 10) / 10

  const hasData = data.length > 0 && totalMinutes > 0

  return (
    <Card className="p-5 border-slate-800 bg-slate-900/60 backdrop-blur-sm flex flex-col justify-between">
      {/* Header with Timeframe Toggles */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4 mb-4">
        <div>
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <PieIcon className="h-4 w-4 text-cyan-400" />
            Subject Time Allocation
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">Focus breakdown across courses</p>
        </div>

        {/* Timeframe selector */}
        <div className="flex items-center rounded-xl border border-slate-800 bg-slate-950/70 p-1 text-xs">
          <button
            onClick={() => onTimeframeChange('week')}
            className={`rounded-lg px-2.5 py-1 font-medium transition cursor-pointer ${
              timeframe === 'week'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Week
          </button>
          <button
            onClick={() => onTimeframeChange('month')}
            className={`rounded-lg px-2.5 py-1 font-medium transition cursor-pointer ${
              timeframe === 'month'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Month
          </button>
          <button
            onClick={() => onTimeframeChange('all')}
            className={`rounded-lg px-2.5 py-1 font-medium transition cursor-pointer ${
              timeframe === 'all'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            All
          </button>
        </div>
      </div>

      {!hasData ? (
        <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-950/30 text-center p-6">
          <Award className="h-8 w-8 text-slate-600 mb-2" />
          <p className="text-sm font-medium text-slate-300">No subject focus recorded</p>
          <p className="text-xs text-slate-500 mt-1 max-w-xs">
            Log study sessions for your courses to see your subject time distribution!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
          {/* Donut Chart with Center Label */}
          <div className="relative h-56 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="minutes"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={92}
                  paddingAngle={3}
                  stroke="rgba(15, 23, 42, 0.8)"
                  strokeWidth={2}
                >
                  {data.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>

            {/* Center Donut Label */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-xl font-bold text-white tracking-tight">{totalHours}h</span>
              <span className="text-[11px] font-medium text-slate-400">Total</span>
            </div>
          </div>

          {/* Detailed Legend List */}
          <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
            {data.map((item) => (
              <div
                key={item.subjectId}
                className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-950/40 p-2.5 hover:border-slate-700/80 transition"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="h-3 w-3 rounded-full shrink-0 shadow-sm"
                    style={{ backgroundColor: item.color }}
                  />
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-white block truncate">
                      {item.name}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {item.hours}h ({item.minutes}m)
                    </span>
                  </div>
                </div>

                <span
                  className="rounded-md px-2 py-0.5 text-xs font-bold shrink-0 font-mono"
                  style={{
                    backgroundColor: `${item.color}20`,
                    color: item.color,
                  }}
                >
                  {item.percentage}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  )
}
