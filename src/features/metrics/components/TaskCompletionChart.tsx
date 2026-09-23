import React from 'react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import { CheckCircle2, ListTodo } from 'lucide-react'
import { Card } from '@/components/common/Card'
import type { TaskCompletionData } from '../types'

interface TaskCompletionChartProps {
  data: TaskCompletionData[]
}

interface CustomTooltipProps {
  active?: boolean
  payload?: Array<{ name: string; value: number; fill: string }>
  label?: string
}

const CustomTooltip: React.FC<CustomTooltipProps> = ({ active, payload, label }) => {
  if (!active || !payload || !payload.length) return null

  const doneVal = payload.find((p) => p.name === 'Done')?.value || 0
  const pendingVal = payload.find((p) => p.name === 'Pending')?.value || 0
  const total = doneVal + pendingVal
  const rate = total > 0 ? Math.round((doneVal / total) * 100) : 0

  return (
    <div className="rounded-xl border border-slate-700/80 bg-slate-900/95 p-3 shadow-2xl backdrop-blur-md text-xs">
      <p className="font-semibold text-white border-b border-slate-800 pb-1 mb-2">{label}</p>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-4 text-emerald-400">
          <span>Done:</span>
          <span className="font-bold">{doneVal} tasks</span>
        </div>
        <div className="flex items-center justify-between gap-4 text-slate-400">
          <span>Pending:</span>
          <span className="font-bold">{pendingVal} tasks</span>
        </div>
        <div className="flex items-center justify-between gap-4 text-indigo-300 font-semibold border-t border-slate-800 pt-1 mt-1">
          <span>Completion Rate:</span>
          <span>{rate}%</span>
        </div>
      </div>
    </div>
  )
}

export const TaskCompletionChart: React.FC<TaskCompletionChartProps> = ({ data }) => {
  const totalDone = data.reduce((sum, d) => sum + d.done, 0)
  const totalPending = data.reduce((sum, d) => sum + d.pending, 0)
  const grandTotal = totalDone + totalPending
  const overallRate = grandTotal > 0 ? Math.round((totalDone / grandTotal) * 100) : 0

  const hasData = grandTotal > 0

  // Format chart data with abbreviated names if too long
  const chartData = data.map((d) => ({
    name: d.subjectName.length > 18 ? `${d.subjectName.slice(0, 16)}...` : d.subjectName,
    fullName: d.subjectName,
    Done: d.done,
    Pending: d.pending,
    rate: d.rate,
    color: d.color,
  }))

  return (
    <Card className="p-5 border-slate-800 bg-slate-900/60 backdrop-blur-sm">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4 mb-4">
        <div>
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            Task Completion Rates
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">Ratio of completed vs pending assignments</p>
        </div>

        {/* Overall Badge */}
        <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-1.5 text-xs">
          <span className="text-slate-400">Overall:</span>
          <span className="font-bold text-white">
            {totalDone}/{grandTotal}
          </span>
          <span className="rounded bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 font-bold">
            {overallRate}%
          </span>
        </div>
      </div>

      {!hasData ? (
        <div className="flex h-56 flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-950/30 text-center p-6">
          <ListTodo className="h-8 w-8 text-slate-600 mb-2" />
          <p className="text-sm font-medium text-slate-300">No tasks tracked yet</p>
          <p className="text-xs text-slate-500 mt-1 max-w-xs">
            Create and complete tasks in your Subjects to see completion metrics!
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Recharts Stacked Horizontal Bar Chart */}
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 10, right: 20, left: 10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#222226" horizontal={false} />
                <XAxis
                  type="number"
                  stroke="#52525b"
                  tick={{ fill: '#a1a1aa', fontSize: 11 }}
                  axisLine={{ stroke: '#27272a' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  stroke="#52525b"
                  tick={{ fill: '#d4d4d8', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={110}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar
                  dataKey="Done"
                  stackId="tasks"
                  fill="#10b981"
                  radius={[4, 0, 0, 4]}
                  maxBarSize={24}
                />
                <Bar
                  dataKey="Pending"
                  stackId="tasks"
                  fill="#27272a"
                  radius={[0, 4, 4, 0]}
                  maxBarSize={24}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Subject Breakdown Badges */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-2 border-t border-slate-800/80">
            {data.map((item) => (
              <div
                key={item.subjectId}
                className="flex items-center justify-between rounded-xl border border-slate-800/60 bg-slate-950/30 p-2.5"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-xs font-medium text-slate-200 truncate">
                    {item.subjectName}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 text-xs">
                  <span className="text-slate-400 font-mono">
                    {item.done}/{item.total}
                  </span>
                  <span
                    className={`font-semibold rounded px-1.5 py-0.5 text-[11px] ${
                      item.rate >= 80
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : item.rate >= 50
                          ? 'bg-indigo-500/15 text-indigo-400'
                          : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {item.rate}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  )
}
