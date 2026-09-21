import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Brain, ArrowRight, Play } from 'lucide-react'
import { Card } from '@/components/common/Card'
import { Button } from '@/components/common/Button'
import { Badge } from '@/components/common/Badge'
import {
  useReviewItemsQuery,
  useSubmitReviewMutation,
} from '../api/useReviews'
import { isItemDue } from '../utils/sm2'
import { ReviewSessionModal } from './ReviewSessionModal'
import type { ReviewItemWithSubject, SM2Rating } from '../types'

export const ReviewsDueWidget: React.FC = () => {
  const { data: reviewItems = [], isLoading } = useReviewItemsQuery()
  const submitReviewMutation = useSubmitReviewMutation()
  const [isSessionOpen, setIsSessionOpen] = useState(false)

  const dueItems = reviewItems.filter((item) => isItemDue(item.next_review_date))

  // Find next due date among non-due items
  const upcomingItems = reviewItems.filter((item) => !isItemDue(item.next_review_date))
  const nextDueDate =
    upcomingItems.length > 0
      ? new Date(upcomingItems[0].next_review_date).toLocaleDateString([], {
          month: 'short',
          day: 'numeric',
        })
      : null

  // Subject breakdown for due items
  const dueBySubject = dueItems.reduce<Record<string, { count: number; color: string; name: string }>>(
    (acc, item) => {
      const key = item.subject?.id || 'general'
      if (!acc[key]) {
        acc[key] = {
          count: 0,
          name: item.subject?.name || 'General',
          color: item.subject?.color || '#6366f1',
        }
      }
      acc[key].count += 1
      return acc
    },
    {},
  )

  const handleRatingSubmit = async (item: ReviewItemWithSubject, rating: SM2Rating) => {
    await submitReviewMutation.mutateAsync({ item, rating })
  }

  if (isLoading) {
    return (
      <Card className="border-slate-800/80 bg-slate-900/60 p-5">
        <div className="animate-pulse flex items-center justify-between">
          <div className="h-5 w-36 rounded bg-slate-800" />
          <div className="h-8 w-24 rounded bg-slate-800" />
        </div>
      </Card>
    )
  }

  return (
    <>
      <Card className="relative overflow-hidden border-indigo-500/20 bg-gradient-to-r from-indigo-950/30 via-slate-900/60 to-slate-900/80 p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Left section: Icon + text */}
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-inner">
              <Brain className="h-5 w-5" />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-100">Spaced Repetition Review</h3>
                {dueItems.length > 0 ? (
                  <Badge variant="amber" size="sm" className="font-bold animate-pulse">
                    {dueItems.length} Due
                  </Badge>
                ) : (
                  <Badge variant="emerald" size="sm">
                    All caught up
                  </Badge>
                )}
              </div>

              {dueItems.length > 0 ? (
                <div className="mt-1 flex items-center gap-2 flex-wrap">
                  <p className="text-xs text-slate-400">
                    Reinforce concepts before memory decay sets in:
                  </p>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {Object.values(dueBySubject).map((subj, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full"
                        style={{
                          backgroundColor: `${subj.color}15`,
                          color: subj.color,
                          borderColor: `${subj.color}30`,
                          borderWidth: '1px',
                        }}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: subj.color }}
                        />
                        {subj.name} ({subj.count})
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="mt-1 text-xs text-slate-400">
                  {reviewItems.length === 0
                    ? 'No review cards yet. Create your first flashcard or topic to start spaced repetition.'
                    : nextDueDate
                      ? `All current reviews completed! Next review scheduled on ${nextDueDate}.`
                      : 'All reviews completed! You are ahead of schedule.'}
                </p>
              )}
            </div>
          </div>

          {/* Right section: Action button */}
          <div className="flex items-center gap-2 shrink-0">
            {dueItems.length > 0 ? (
              <Button
                variant="primary"
                size="sm"
                icon={<Play className="h-3.5 w-3.5" />}
                onClick={() => setIsSessionOpen(true)}
              >
                Review Due ({dueItems.length})
              </Button>
            ) : null}

            <Link to="/reviews">
              <Button variant="outline" size="sm" icon={<ArrowRight className="h-3.5 w-3.5" />}>
                View Deck
              </Button>
            </Link>
          </div>
        </div>
      </Card>

      {/* Interactive Review Session Modal */}
      <ReviewSessionModal
        isOpen={isSessionOpen}
        items={dueItems}
        onClose={() => setIsSessionOpen(false)}
        onSubmitRating={handleRatingSubmit}
      />
    </>
  )
}
