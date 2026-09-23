import React, { useState, useMemo } from 'react'
import {
  Brain,
  Plus,
  Play,
  Search,
  TrendingUp,
  Layers,
  Clock,
  RotateCw,
  CheckCircle2,
} from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Card } from '@/components/common/Card'
import { Button } from '@/components/common/Button'
import { useSubjectsQuery } from '@/features/subjects'
import {
  useReviewItemsQuery,
  useReviewLogsQuery,
  useCreateReviewItemMutation,
  useUpdateReviewItemMutation,
  useDeleteReviewItemMutation,
  useSubmitReviewMutation,
} from '../api/useReviews'
import { ReviewCard } from '../components/ReviewCard'
import { ReviewItemModal } from '../components/ReviewItemModal'
import { ReviewSessionModal } from '../components/ReviewSessionModal'
import { isItemDue } from '../utils/sm2'
import type {
  ReviewItemWithSubject,
  ReviewItemFormData,
  ReviewItemType,
  SM2Rating,
} from '../types'

export const ReviewsPage: React.FC = () => {
  const { data: items = [], isLoading, refetch, isRefetching } = useReviewItemsQuery()
  const { data: logs = [] } = useReviewLogsQuery()
  const { data: subjects = [] } = useSubjectsQuery()

  const createItemMutation = useCreateReviewItemMutation()
  const updateItemMutation = useUpdateReviewItemMutation()
  const deleteItemMutation = useDeleteReviewItemMutation()
  const submitReviewMutation = useSubmitReviewMutation()

  // Filter & Search states
  const [search, setSearch] = useState('')
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('all')
  const [selectedType, setSelectedType] = useState<ReviewItemType | 'all'>('all')
  const [dueOnly, setDueOnly] = useState(false)

  // Modal states
  const [isItemModalOpen, setIsItemModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<ReviewItemWithSubject | null>(null)
  const [isSessionOpen, setIsSessionOpen] = useState(false)
  const [sessionDeck, setSessionDeck] = useState<ReviewItemWithSubject[]>([])

  // Derived counts
  const dueItems = useMemo(() => items.filter((item) => isItemDue(item.next_review_date)), [items])

  // Filtered deck items
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (dueOnly && !isItemDue(item.next_review_date)) return false
      if (selectedSubjectId !== 'all' && item.subject_id !== selectedSubjectId) return false
      if (selectedType !== 'all' && item.type !== selectedType) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        const matchTitle = item.title.toLowerCase().includes(q)
        const matchContent = item.content.toLowerCase().includes(q)
        const matchSubj = item.subject?.name.toLowerCase().includes(q)
        if (!matchTitle && !matchContent && !matchSubj) return false
      }
      return true
    })
  }, [items, dueOnly, selectedSubjectId, selectedType, search])

  // Metrics calculations
  const totalReviewsCount = logs.length
  const positiveReviewsCount = logs.filter((l) => l.rating >= 2).length
  const retentionRate =
    totalReviewsCount > 0 ? Math.round((positiveReviewsCount / totalReviewsCount) * 100) : 0

  // Start session with due items (or all filtered if none due)
  const handleStartDueSession = () => {
    if (dueItems.length > 0) {
      setSessionDeck(dueItems)
    } else {
      setSessionDeck(filteredItems)
    }
    setIsSessionOpen(true)
  }

  // Quick single card review
  const handleQuickReview = (item: ReviewItemWithSubject) => {
    setSessionDeck([item])
    setIsSessionOpen(true)
  }

  // Form submit handler
  const handleFormSubmit = async (formData: ReviewItemFormData) => {
    if (editingItem) {
      await updateItemMutation.mutateAsync({
        id: editingItem.id,
        updates: formData,
      })
    } else {
      await createItemMutation.mutateAsync(formData)
    }
  }

  // Delete handler
  const handleDelete = async (id: string) => {
    await deleteItemMutation.mutateAsync(id)
  }

  // Rating submit in session
  const handleRatingSubmit = async (item: ReviewItemWithSubject, rating: SM2Rating) => {
    await submitReviewMutation.mutateAsync({ item, rating })
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      <PageHeader
        title="Spaced Repetition & Reviews"
        description="Algorithmically scheduled recall sessions using SuperMemo SM-2 to lock concepts into long-term memory."
        action={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={<RotateCw className={`h-3.5 w-3.5 ${isRefetching ? 'animate-spin' : ''}`} />}
              onClick={() => refetch()}
              disabled={isRefetching}
            >
              Refresh
            </Button>

            {items.length > 0 && (
              <Button
                variant={dueItems.length > 0 ? 'primary' : 'outline'}
                size="sm"
                icon={<Play className="h-4 w-4" />}
                onClick={handleStartDueSession}
              >
                {dueItems.length > 0 ? `Review Due (${dueItems.length})` : 'Practice Deck'}
              </Button>
            )}

            <Button
              variant="primary"
              size="sm"
              icon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setEditingItem(null)
                setIsItemModalOpen(true)
              }}
            >
              Add Item
            </Button>
          </div>
        }
      />

      {/* Top Stats Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Deck Items */}
        <Card className="border-slate-800/80 bg-slate-900/60 p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Total Deck</span>
            <Layers className="h-4 w-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-bold text-white">{items.length}</div>
          <p className="mt-1 text-[11px] text-slate-400">Flashcards & topics</p>
        </Card>

        {/* Due For Review */}
        <Card className="border-slate-800/80 bg-slate-900/60 p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Due For Review</span>
            <Clock className={`h-4 w-4 ${dueItems.length > 0 ? 'text-amber-400' : 'text-slate-400'}`} />
          </div>
          <div
            className={`text-2xl font-bold ${
              dueItems.length > 0 ? 'text-amber-400' : 'text-emerald-400'
            }`}
          >
            {dueItems.length}
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            {dueItems.length > 0 ? 'Scheduled for today or overdue' : 'All caught up!'}
          </p>
        </Card>

        {/* Total Reviews Completed */}
        <Card className="border-slate-800/80 bg-slate-900/60 p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Reviews Logged</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-white">{totalReviewsCount}</div>
          <p className="mt-1 text-[11px] text-slate-400">Lifetime recall attempts</p>
        </Card>

        {/* Retention Rate */}
        <Card className="border-slate-800 bg-slate-900/40 p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Retention Rate</span>
            <TrendingUp className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold text-cyan-400">
            {totalReviewsCount > 0 ? `${retentionRate}%` : 'N/A'}
          </div>
          <p className="mt-1 text-[11px] text-slate-400">Hard / Good / Easy passes</p>
        </Card>
      </div>

      {/* Filter and Search Bar */}
      <Card className="border-slate-800/80 bg-slate-900/60 p-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search prompts or answers..."
              className="w-full rounded-xl border border-slate-800 bg-slate-950/70 pl-9 pr-3.5 py-2 text-xs text-slate-200 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div className="flex items-center gap-2.5 w-full md:w-auto flex-wrap">
            {/* Subject Filter */}
            <select
              value={selectedSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="all">All Subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            {/* Type Filter */}
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value as ReviewItemType | 'all')}
              className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="all">All Types</option>
              <option value="flashcard">Flashcards (Q&A)</option>
              <option value="topic">Topics to Recall</option>
            </select>

            {/* Due Only Toggle */}
            <button
              type="button"
              onClick={() => setDueOnly(!dueOnly)}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition cursor-pointer ${
                dueOnly
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                  : 'border-slate-800 bg-slate-950/70 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>Due Only ({dueItems.length})</span>
            </button>
          </div>
        </div>
      </Card>

      {/* Review Items Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-44 rounded-2xl bg-slate-900/60 border border-slate-800" />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 mb-3">
            <Brain className="h-6 w-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-200">No Review Items Found</h3>
          <p className="mt-1 text-xs text-slate-400 max-w-sm mx-auto">
            {items.length === 0
              ? 'Start scheduling concepts and flashcards for spaced repetition review to improve your recall.'
              : 'No items match your active search filters.'}
          </p>
          <div className="mt-5">
            <Button
              variant="primary"
              size="sm"
              icon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setEditingItem(null)
                setIsItemModalOpen(true)
              }}
            >
              Create Review Item
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item) => (
            <ReviewCard
              key={item.id}
              item={item}
              onEdit={(it) => {
                setEditingItem(it)
                setIsItemModalOpen(true)
              }}
              onDelete={handleDelete}
              onQuickReview={handleQuickReview}
            />
          ))}
        </div>
      )}

      {/* Modals */}
      <ReviewItemModal
        isOpen={isItemModalOpen}
        initialData={editingItem}
        onClose={() => {
          setIsItemModalOpen(false)
          setEditingItem(null)
        }}
        onSubmit={handleFormSubmit}
        onDelete={handleDelete}
        isSubmitting={createItemMutation.isPending || updateItemMutation.isPending}
      />

      <ReviewSessionModal
        isOpen={isSessionOpen}
        items={sessionDeck}
        onClose={() => setIsSessionOpen(false)}
        onSubmitRating={handleRatingSubmit}
      />
    </div>
  )
}
