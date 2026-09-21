import React from 'react'
import { Link } from 'react-router-dom'
import { Brain, ArrowRight } from 'lucide-react'
import { Card } from '@/components/common/Card'
import { Button } from '@/components/common/Button'
import { useReviewItemsQuery, useReviewLogsQuery } from '../api/useReviews'

export const ReviewMetricsCard: React.FC = () => {
  const { data: items = [], isLoading: itemsLoading } = useReviewItemsQuery()
  const { data: logs = [], isLoading: logsLoading } = useReviewLogsQuery()

  const isLoading = itemsLoading || logsLoading

  // 1. Retention rate calculation
  const totalReviews = logs.length
  const successfulReviews = logs.filter((l) => l.rating >= 2).length
  const retentionRate =
    totalReviews > 0 ? Math.round((successfulReviews / totalReviews) * 100) : 0

  // 2. Mastery breakdown by interval stage
  const learningCount = items.filter((i) => i.interval_days < 3).length
  const reviewingCount = items.filter(
    (i) => i.interval_days >= 3 && i.interval_days < 21,
  ).length
  const masteredCount = items.filter((i) => i.interval_days >= 21).length

  // 3. Recall grades distribution
  const againCount = logs.filter((l) => l.rating === 1).length
  const hardCount = logs.filter((l) => l.rating === 2).length
  const goodCount = logs.filter((l) => l.rating === 3).length
  const easyCount = logs.filter((l) => l.rating === 4).length

  // 4. Average Ease Factor
  const avgEase =
    items.length > 0
      ? (
          items.reduce((sum, item) => sum + Number(item.ease_factor), 0) / items.length
        ).toFixed(2)
      : '2.50'

  if (isLoading) {
    return (
      <Card className="p-6 border-slate-800 bg-slate-900/60 animate-pulse">
        <div className="h-6 w-48 rounded bg-slate-800 mb-4" />
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-20 rounded-xl bg-slate-800" />
          ))}
        </div>
      </Card>
    )
  }

  return (
    <Card className="p-6 border-slate-800 bg-slate-900/60 backdrop-blur-sm">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800/80 mb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Brain className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-100">
              Spaced Repetition & Retention
            </h3>
            <p className="text-xs text-slate-400">
              SuperMemo SM-2 memory retention and mastery analytics
            </p>
          </div>
        </div>

        <Link to="/reviews">
          <Button variant="outline" size="sm" icon={<ArrowRight className="h-3.5 w-3.5" />}>
            Open Review Deck
          </Button>
        </Link>
      </div>

      {/* 4 Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <span className="text-xs text-slate-400 block mb-1">Total Cards & Topics</span>
          <span className="text-2xl font-bold text-white font-mono">{items.length}</span>
          <span className="text-[11px] text-slate-500 block mt-1">in active rotation</span>
        </div>

        <div className="rounded-xl border border-indigo-500/20 bg-indigo-950/20 p-4">
          <span className="text-xs text-indigo-300 block mb-1">Recall Retention Rate</span>
          <span className="text-2xl font-bold text-indigo-400 font-mono">
            {totalReviews > 0 ? `${retentionRate}%` : 'N/A'}
          </span>
          <span className="text-[11px] text-slate-400 block mt-1">
            {successfulReviews} of {totalReviews} recalls passed
          </span>
        </div>

        <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/20 p-4">
          <span className="text-xs text-emerald-300 block mb-1">Mastered Concepts</span>
          <span className="text-2xl font-bold text-emerald-400 font-mono">
            {masteredCount}
          </span>
          <span className="text-[11px] text-slate-400 block mt-1">interval &gt; 21 days</span>
        </div>

        <div className="rounded-xl border border-purple-500/20 bg-purple-950/20 p-4">
          <span className="text-xs text-purple-300 block mb-1">Average Ease Factor</span>
          <span className="text-2xl font-bold text-purple-400 font-mono">{avgEase}</span>
          <span className="text-[11px] text-slate-400 block mt-1">baseline 2.50 (higher = easier)</span>
        </div>
      </div>

      {/* Mastery Progress Bar */}
      <div className="space-y-2 mb-6">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-300">Mastery Distribution</span>
          <span className="text-slate-400">
            {items.length === 0
              ? 'No items created yet'
              : `${masteredCount} Mastered · ${reviewingCount} Reviewing · ${learningCount} Learning`}
          </span>
        </div>

        {items.length > 0 ? (
          <div className="h-3 w-full rounded-full bg-slate-800 overflow-hidden flex">
            {/* Mastered */}
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${(masteredCount / items.length) * 100}%` }}
              title={`Mastered: ${masteredCount}`}
            />
            {/* Reviewing */}
            <div
              className="h-full bg-indigo-500 transition-all duration-300"
              style={{ width: `${(reviewingCount / items.length) * 100}%` }}
              title={`Reviewing: ${reviewingCount}`}
            />
            {/* Learning */}
            <div
              className="h-full bg-amber-500 transition-all duration-300"
              style={{ width: `${(learningCount / items.length) * 100}%` }}
              title={`Learning: ${learningCount}`}
            />
          </div>
        ) : (
          <div className="h-3 w-full rounded-full bg-slate-800" />
        )}

        <div className="flex items-center gap-4 text-[11px] text-slate-400 pt-1">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Mastered (&gt;21d)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-indigo-400" />
            Reviewing (3-21d)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            Learning (&lt;3d)
          </span>
        </div>
      </div>

      {/* Recall Grades Breakdown */}
      {totalReviews > 0 && (
        <div className="pt-4 border-t border-slate-800/80">
          <p className="text-xs font-semibold text-slate-400 mb-3">Recall Grades History</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
            <div className="p-2.5 rounded-lg border border-rose-500/20 bg-rose-500/5">
              <span className="text-rose-400 font-bold block text-sm">{againCount}</span>
              <span className="text-slate-400 text-[11px]">Again (Fail)</span>
            </div>
            <div className="p-2.5 rounded-lg border border-amber-500/20 bg-amber-500/5">
              <span className="text-amber-400 font-bold block text-sm">{hardCount}</span>
              <span className="text-slate-400 text-[11px]">Hard (Pass)</span>
            </div>
            <div className="p-2.5 rounded-lg border border-indigo-500/20 bg-indigo-500/5">
              <span className="text-indigo-400 font-bold block text-sm">{goodCount}</span>
              <span className="text-slate-400 text-[11px]">Good (Normal)</span>
            </div>
            <div className="p-2.5 rounded-lg border border-emerald-500/20 bg-emerald-500/5">
              <span className="text-emerald-400 font-bold block text-sm">{easyCount}</span>
              <span className="text-slate-400 text-[11px]">Easy (Mastered)</span>
            </div>
          </div>
        </div>
      )}
    </Card>
  )
}
