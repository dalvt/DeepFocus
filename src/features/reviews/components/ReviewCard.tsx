import React, { useState } from 'react'
import {
  HelpCircle,
  FileText,
  Clock,
  CheckCircle2,
  Edit2,
  Trash2,
  Play,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import { Card } from '@/components/common/Card'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import type { ReviewItemWithSubject } from '../types'
import { isItemDue, formatIntervalPreview } from '../utils/sm2'

interface ReviewCardProps {
  item: ReviewItemWithSubject
  onEdit: (item: ReviewItemWithSubject) => void
  onDelete: (id: string) => void
  onQuickReview?: (item: ReviewItemWithSubject) => void
}

export const ReviewCard: React.FC<ReviewCardProps> = ({
  item,
  onEdit,
  onDelete,
  onQuickReview,
}) => {
  const [expanded, setExpanded] = useState(false)
  const isDue = isItemDue(item.next_review_date)

  const getDueLabel = (dateStr: string) => {
    const due = new Date(dateStr)
    const now = new Date()
    const diffMs = due.getTime() - now.getTime()
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24))

    if (diffDays <= 0) return 'Due Now'
    if (diffDays === 1) return 'Due tomorrow'
    return `In ${diffDays} days`
  }

  return (
    <Card className="group relative flex flex-col justify-between border-slate-800/80 bg-slate-900/60 p-4 transition-all hover:border-slate-700/80 hover:bg-slate-900/90">
      <div>
        {/* Top Header / Metadata badges */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 flex-wrap">
            {/* Review Type Badge */}
            <span
              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${
                item.type === 'flashcard'
                  ? 'bg-indigo-500/10 text-indigo-300 border border-indigo-500/20'
                  : 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
              }`}
            >
              {item.type === 'flashcard' ? (
                <HelpCircle className="h-3 w-3" />
              ) : (
                <FileText className="h-3 w-3" />
              )}
              {item.type === 'flashcard' ? 'Flashcard' : 'Topic'}
            </span>

            {/* Subject Pill */}
            {item.subject && (
              <span
                className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium"
                style={{
                  backgroundColor: `${item.subject.color}15`,
                  color: item.subject.color,
                  borderColor: `${item.subject.color}30`,
                  borderWidth: '1px',
                }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: item.subject.color }}
                />
                {item.subject.name}
              </span>
            )}
          </div>

          {/* Due Status Pill */}
          <Badge
            variant={isDue ? 'amber' : 'slate'}
            size="sm"
            className={isDue ? 'animate-pulse font-semibold' : 'text-slate-400'}
          >
            <Clock className="h-3 w-3 mr-1" />
            {getDueLabel(item.next_review_date)}
          </Badge>
        </div>

        {/* Title / Question */}
        <h4 className="text-sm font-semibold text-slate-100 line-clamp-2 group-hover:text-white transition">
          {item.title}
        </h4>

        {/* Task association if any */}
        {item.task && (
          <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-400">
            <CheckCircle2 className="h-3 w-3 text-slate-500" />
            <span>Task: {item.task.title}</span>
          </p>
        )}

        {/* Collapsible Answer / Content */}
        {item.content && (
          <div className="mt-3">
            <button
              type="button"
              onClick={() => setExpanded(!expanded)}
              className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 font-medium transition cursor-pointer"
            >
              {expanded ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5" />
                  Hide {item.type === 'flashcard' ? 'Answer' : 'Key Points'}
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5" />
                  Show {item.type === 'flashcard' ? 'Answer' : 'Key Points'}
                </>
              )}
            </button>

            {expanded && (
              <div className="mt-2 rounded-xl bg-slate-950/80 border border-slate-800/80 p-3 text-xs text-slate-300 whitespace-pre-wrap leading-relaxed">
                {item.content}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer: SM-2 Stats & Action Buttons */}
      <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
        <div className="flex items-center gap-3">
          <span title="Current review interval">
            Interval:{' '}
            <strong className="text-slate-200">
              {formatIntervalPreview(item.interval_days)}
            </strong>
          </span>
          <span title="Total consecutive successful recalls">
            Reps: <strong className="text-slate-200">{item.repetitions}</strong>
          </span>
          <span title="SM-2 Ease Factor">
            EF: <strong className="text-slate-200">{item.ease_factor}</strong>
          </span>
        </div>

        <div className="flex items-center gap-1">
          {onQuickReview && isDue && (
            <Button
              variant="primary"
              size="sm"
              className="h-7 px-2 text-xs"
              icon={<Play className="h-3 w-3" />}
              onClick={() => onQuickReview(item)}
            >
              Review
            </Button>
          )}

          <button
            type="button"
            onClick={() => onEdit(item)}
            title="Edit Item"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition"
          >
            <Edit2 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onDelete(item.id)}
            title="Delete Item"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-400 transition"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </Card>
  )
}
