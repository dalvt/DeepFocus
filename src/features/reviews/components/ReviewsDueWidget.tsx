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

  if (isLoading || dueItems.length === 0) {
    return null
  }

  return (
    <>
      <Card className="border-purple-500/20 bg-purple-500/5 p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Left section: Icon + text */}
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <Brain className="h-4 w-4" />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-semibold text-slate-200">Reviews Due Today</h3>
                <Badge variant="amber" size="sm">
                  {dueItems.length} Due
                </Badge>
              </div>

              <div className="mt-0.5 flex items-center gap-2 flex-wrap text-xs text-slate-400">
                <span>Active topics:</span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {Object.values(dueBySubject).map((subj, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md"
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
            </div>
          </div>

          {/* Right section: Action button */}
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="primary"
              size="sm"
              icon={<Play className="h-3.5 w-3.5" />}
              onClick={() => setIsSessionOpen(true)}
            >
              Start Review ({dueItems.length})
            </Button>

            <Link to="/reviews">
              <Button variant="outline" size="sm" icon={<ArrowRight className="h-3.5 w-3.5" />}>
                Deck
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
