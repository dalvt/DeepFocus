import type { SM2Rating, SM2Result } from '../types'

interface SM2Input {
  rating: SM2Rating
  interval_days: number
  repetitions: number
  ease_factor: number
}

/**
 * SuperMemo SM-2 Spaced Repetition Algorithm
 *
 * Ratings:
 * 1: Again (q=1) - Complete blackout / failure
 * 2: Hard  (q=3) - Successful recall with difficulty
 * 3: Good  (q=4) - Normal recall with moderate effort
 * 4: Easy  (q=5) - Instant recall with zero effort
 */
export function calculateSM2({
  rating,
  interval_days: currentInterval,
  repetitions,
  ease_factor: currentEF,
}: SM2Input): SM2Result {
  // Convert 1-4 rating to SM-2 quality grade q (0 to 5)
  const qMap: Record<SM2Rating, number> = {
    1: 1, // Again
    2: 3, // Hard
    3: 4, // Good
    4: 5, // Easy
  }
  const q = qMap[rating]

  // Calculate new Ease Factor (EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)))
  // Minimum EF is 1.3
  const rawEF = currentEF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  const newEF = Math.max(1.3, Math.round(rawEF * 100) / 100)

  let nextInterval: number
  let nextRepetitions: number

  if (rating === 1) {
    // Failure / Again resets repetition streak
    nextRepetitions = 0
    nextInterval = 1
  } else {
    // Successful recall
    if (repetitions === 0) {
      nextInterval = rating === 4 ? 3 : rating === 2 ? 1 : 1
    } else if (repetitions === 1) {
      nextInterval = rating === 4 ? 8 : rating === 2 ? 3 : 6
    } else {
      if (rating === 2) {
        // Hard: conservative interval expansion
        nextInterval = Math.max(currentInterval + 1, Math.round(currentInterval * 1.2))
      } else if (rating === 4) {
        // Easy: aggressive expansion with bonus
        nextInterval = Math.round(currentInterval * newEF * 1.3)
      } else {
        // Good: standard SM-2 expansion
        nextInterval = Math.round(currentInterval * newEF)
      }
      // Ensure monotonic growth for consecutive passes
      if (nextInterval <= currentInterval) {
        nextInterval = currentInterval + 1
      }
    }
    nextRepetitions = repetitions + 1
  }

  const nextDate = new Date()
  nextDate.setDate(nextDate.getDate() + nextInterval)

  return {
    interval_days: nextInterval,
    repetitions: nextRepetitions,
    ease_factor: newEF,
    next_review_date: nextDate.toISOString(),
  }
}

/**
 * Returns a human-friendly string for the interval resulting from a given grade
 * e.g., "1d", "3d", "6d", "14d"
 */
export function formatIntervalPreview(days: number): string {
  if (days < 1) return 'Today'
  if (days === 1) return '1d'
  if (days < 30) return `${days}d`
  const months = Math.round(days / 30)
  if (months < 12) return `${months}mo`
  const years = Math.round((days / 365) * 10) / 10
  return `${years}y`
}

export function getIntervalPreview(
  item: { interval_days: number; repetitions: number; ease_factor: number },
  rating: SM2Rating,
): string {
  const result = calculateSM2({
    rating,
    interval_days: item.interval_days,
    repetitions: item.repetitions,
    ease_factor: item.ease_factor,
  })
  return formatIntervalPreview(result.interval_days)
}

/**
 * Check if a review item is currently due (scheduled <= now)
 */
export function isItemDue(nextReviewDate: string): boolean {
  return new Date(nextReviewDate).getTime() <= Date.now()
}
