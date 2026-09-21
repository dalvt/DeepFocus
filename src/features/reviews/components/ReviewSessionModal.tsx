import React, { useState, useEffect, useCallback } from 'react'
import {
  X,
  Sparkles,
  HelpCircle,
  FileText,
  CheckCircle2,
  Award,
} from 'lucide-react'
import { Button } from '@/components/common/Button'
import type { ReviewItemWithSubject, SM2Rating, ReviewSessionSummary } from '../types'
import { getIntervalPreview } from '../utils/sm2'

interface ReviewSessionModalProps {
  isOpen: boolean
  items: ReviewItemWithSubject[]
  onClose: () => void
  onSubmitRating: (item: ReviewItemWithSubject, rating: SM2Rating) => Promise<unknown>
}

const ReviewSessionContent: React.FC<{
  items: ReviewItemWithSubject[]
  onClose: () => void
  onSubmitRating: (item: ReviewItemWithSubject, rating: SM2Rating) => Promise<unknown>
}> = ({ items, onClose, onSubmitRating }) => {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isRevealed, setIsRevealed] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [summary, setSummary] = useState<ReviewSessionSummary>({
    totalReviewed: 0,
    againCount: 0,
    hardCount: 0,
    goodCount: 0,
    easyCount: 0,
  })
  const [isFinished, setIsFinished] = useState(false)

  const currentItem = items[currentIndex]

  // Handle rating submission
  const handleRate = useCallback(
    async (rating: SM2Rating) => {
      if (!currentItem || isSubmitting) return

      try {
        setIsSubmitting(true)
        await onSubmitRating(currentItem, rating)

        setSummary((prev) => ({
          totalReviewed: prev.totalReviewed + 1,
          againCount: prev.againCount + (rating === 1 ? 1 : 0),
          hardCount: prev.hardCount + (rating === 2 ? 1 : 0),
          goodCount: prev.goodCount + (rating === 3 ? 1 : 0),
          easyCount: prev.easyCount + (rating === 4 ? 1 : 0),
        }))

        if (currentIndex + 1 < items.length) {
          setCurrentIndex((idx) => idx + 1)
          setIsRevealed(false)
        } else {
          setIsFinished(true)
        }
      } finally {
        setIsSubmitting(false)
      }
    },
    [currentItem, currentIndex, isSubmitting, items.length, onSubmitRating],
  )

  // Keyboard navigation
  useEffect(() => {
    if (isFinished) return

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is typing in an input
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return
      }

      if (e.code === 'Space') {
        e.preventDefault()
        setIsRevealed((prev) => !prev)
      } else if (e.key === '1' && isRevealed) {
        e.preventDefault()
        handleRate(1)
      } else if (e.key === '2' && isRevealed) {
        e.preventDefault()
        handleRate(2)
      } else if (e.key === '3' && isRevealed) {
        e.preventDefault()
        handleRate(3)
      } else if (e.key === '4' && isRevealed) {
        e.preventDefault()
        handleRate(4)
      } else if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleRate, isFinished, isRevealed, onClose])

  // Empty state if no items to review
  if (items.length === 0) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center shadow-2xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 mb-4">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h3 className="text-lg font-bold text-slate-100">All Caught Up!</h3>
          <p className="mt-2 text-sm text-slate-400">
            No items are currently due for review. Take a break or add new flashcards and topics to
            your deck.
          </p>
          <div className="mt-6 flex justify-center">
            <Button variant="primary" onClick={onClose}>
              Return to Deck
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // Finished Session Screen
  if (isFinished) {
    const successRate =
      summary.totalReviewed > 0
        ? Math.round(
            ((summary.hardCount + summary.goodCount + summary.easyCount) /
              summary.totalReviewed) *
              100,
          )
        : 0

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
        <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl text-center animate-in fade-in zoom-in-95 duration-200">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-500 to-cyan-400 text-white shadow-lg shadow-indigo-500/30 mb-4">
            <Award className="h-8 w-8" />
          </div>

          <h3 className="text-xl font-bold text-white">Review Session Complete!</h3>
          <p className="mt-1 text-sm text-slate-400">
            Great job reinforcing your memory with spaced repetition.
          </p>

          <div className="my-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <span className="text-xs text-slate-400 block mb-1">Reviewed</span>
              <span className="text-xl font-bold text-white">{summary.totalReviewed}</span>
            </div>
            <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3">
              <span className="text-xs text-rose-300 block mb-1">Again</span>
              <span className="text-xl font-bold text-rose-400">{summary.againCount}</span>
            </div>
            <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3">
              <span className="text-xs text-amber-300 block mb-1">Hard</span>
              <span className="text-xl font-bold text-amber-400">{summary.hardCount}</span>
            </div>
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3">
              <span className="text-xs text-emerald-300 block mb-1">Good/Easy</span>
              <span className="text-xl font-bold text-emerald-400">
                {summary.goodCount + summary.easyCount}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-3 text-xs text-slate-400 mb-6">
            Recall Success Rate:{' '}
            <strong className="text-emerald-400 text-sm font-semibold">{successRate}%</strong>
          </div>

          <Button variant="primary" size="md" className="w-full" onClick={onClose}>
            Back to Dashboard & Reviews
          </Button>
        </div>
      </div>
    )
  }

  const progressPercent = Math.round((currentIndex / items.length) * 100)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md">
      <div className="w-full max-w-2xl flex flex-col rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Progress Bar & Header */}
        <div className="border-b border-slate-800/80 px-6 py-4 bg-slate-950/60">
          <div className="flex items-center justify-between gap-4 mb-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Item {currentIndex + 1} of {items.length}
              </span>

              {currentItem.subject && (
                <span
                  className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium"
                  style={{
                    backgroundColor: `${currentItem.subject.color}15`,
                    color: currentItem.subject.color,
                    borderColor: `${currentItem.subject.color}30`,
                    borderWidth: '1px',
                  }}
                >
                  {currentItem.subject.name}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition"
              title="Exit Session (Esc)"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Progress bar track */}
          <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all duration-300 rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Card Body */}
        <div className="p-8 flex-1 flex flex-col justify-between min-h-[360px] bg-slate-900">
          {/* Top mode indicator */}
          <div className="flex items-center justify-between mb-4">
            <span
              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ${
                currentItem.type === 'flashcard'
                  ? 'bg-indigo-500/10 text-indigo-300 border border-indigo-500/20'
                  : 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
              }`}
            >
              {currentItem.type === 'flashcard' ? (
                <HelpCircle className="h-3.5 w-3.5" />
              ) : (
                <FileText className="h-3.5 w-3.5" />
              )}
              {currentItem.type === 'flashcard' ? 'Flashcard' : 'Topic to Recall'}
            </span>

            <span className="text-xs text-slate-500">
              Repetition #{currentItem.repetitions + 1}
            </span>
          </div>

          {/* Front / Prompt Section */}
          <div className="my-auto py-4 text-center">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-100 leading-snug">
              {currentItem.title}
            </h2>

            {/* Answer / Back section (revealed) */}
            {isRevealed && (
              <div className="mt-8 rounded-2xl border border-slate-800/80 bg-slate-950/70 p-6 text-left animate-in fade-in slide-in-from-bottom-3 duration-200">
                <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  {currentItem.type === 'flashcard' ? 'Answer' : 'Key Concepts / Summary'}
                </p>
                <div className="text-sm sm:text-base text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {currentItem.content || (
                    <span className="italic text-slate-500">No content provided</span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Interaction Area */}
          <div className="pt-6 border-t border-slate-800/80 mt-6">
            {!isRevealed ? (
              <div className="flex flex-col items-center gap-2">
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full sm:w-auto px-8"
                  onClick={() => setIsRevealed(true)}
                  icon={<Sparkles className="h-4 w-4" />}
                >
                  Show Answer / Key Points
                </Button>
                <span className="text-[11px] text-slate-500">Press [Space] to flip</span>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-center text-slate-400">
                  Rate your recall to update SM-2 interval:
                </p>

                {/* SM-2 Grade Buttons */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {/* Rating 1: Again */}
                  <button
                    type="button"
                    onClick={() => handleRate(1)}
                    disabled={isSubmitting}
                    className="flex flex-col items-center justify-center p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 hover:border-rose-500/50 transition cursor-pointer"
                  >
                    <span className="text-xs font-semibold flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                      Again (1)
                    </span>
                    <span className="text-[11px] text-rose-400/80 mt-1">
                      {getIntervalPreview(currentItem, 1)}
                    </span>
                  </button>

                  {/* Rating 2: Hard */}
                  <button
                    type="button"
                    onClick={() => handleRate(2)}
                    disabled={isSubmitting}
                    className="flex flex-col items-center justify-center p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 hover:border-amber-500/50 transition cursor-pointer"
                  >
                    <span className="text-xs font-semibold flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                      Hard (2)
                    </span>
                    <span className="text-[11px] text-amber-400/80 mt-1">
                      {getIntervalPreview(currentItem, 2)}
                    </span>
                  </button>

                  {/* Rating 3: Good */}
                  <button
                    type="button"
                    onClick={() => handleRate(3)}
                    disabled={isSubmitting}
                    className="flex flex-col items-center justify-center p-3 rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20 hover:border-indigo-500/50 transition cursor-pointer"
                  >
                    <span className="text-xs font-semibold flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
                      Good (3)
                    </span>
                    <span className="text-[11px] text-indigo-400/80 mt-1">
                      {getIntervalPreview(currentItem, 3)}
                    </span>
                  </button>

                  {/* Rating 4: Easy */}
                  <button
                    type="button"
                    onClick={() => handleRate(4)}
                    disabled={isSubmitting}
                    className="flex flex-col items-center justify-center p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 hover:border-emerald-500/50 transition cursor-pointer"
                  >
                    <span className="text-xs font-semibold flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      Easy (4)
                    </span>
                    <span className="text-[11px] text-emerald-400/80 mt-1">
                      {getIntervalPreview(currentItem, 4)}
                    </span>
                  </button>
                </div>

                <p className="text-[11px] text-center text-slate-500">
                  Keyboard shortcuts: [1] Again · [2] Hard · [3] Good · [4] Easy
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export const ReviewSessionModal: React.FC<ReviewSessionModalProps> = ({
  isOpen,
  items,
  onClose,
  onSubmitRating,
}) => {
  if (!isOpen) return null

  return (
    <ReviewSessionContent
      key={items.map((i) => i.id).join('-')}
      items={items}
      onClose={onClose}
      onSubmitRating={onSubmitRating}
    />
  )
}
