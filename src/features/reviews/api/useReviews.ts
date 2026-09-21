import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type {
  ReviewItemWithSubject,
  ReviewItemFormData,
  ReviewLog,
  SM2Rating,
} from '../types'
import type { ReviewItemInsert, ReviewItemUpdate } from '@/types/database.types'
import { calculateSM2 } from '../utils/sm2'

export const REVIEWS_QUERY_KEY = ['review_items'] as const
export const REVIEW_LOGS_QUERY_KEY = ['review_logs'] as const

export const useReviewItemsQuery = () => {
  return useQuery({
    queryKey: REVIEWS_QUERY_KEY,
    queryFn: async (): Promise<ReviewItemWithSubject[]> => {
      const { data, error } = await supabase
        .from('review_items')
        .select('*, subject:subjects(id, name, color), task:tasks(id, title)')
        .order('next_review_date', { ascending: true })

      if (error) {
        throw error
      }

      return (data || []) as ReviewItemWithSubject[]
    },
  })
}

export const useReviewLogsQuery = () => {
  return useQuery({
    queryKey: REVIEW_LOGS_QUERY_KEY,
    queryFn: async (): Promise<ReviewLog[]> => {
      const { data, error } = await supabase
        .from('review_logs')
        .select('*')
        .order('reviewed_at', { ascending: false })
        .limit(200)

      if (error) {
        throw error
      }

      return (data || []) as ReviewLog[]
    },
  })
}

export const useCreateReviewItemMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (formData: ReviewItemFormData) => {
      const payload: ReviewItemInsert = {
        title: formData.title.trim() || 'Untitled Review Item',
        content: formData.content?.trim() || '',
        type: formData.type,
        subject_id: formData.subject_id || null,
        task_id: formData.task_id || null,
        ease_factor: 2.5,
        interval_days: 0,
        repetitions: 0,
        next_review_date: new Date().toISOString(),
      }

      const { data, error } = await supabase
        .from('review_items')
        .insert(payload)
        .select('*, subject:subjects(id, name, color), task:tasks(id, title)')
        .single()

      if (error) throw error
      return data as ReviewItemWithSubject
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: REVIEWS_QUERY_KEY })
    },
  })
}

export const useUpdateReviewItemMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      id,
      updates,
    }: {
      id: string
      updates: Partial<ReviewItemFormData>
    }) => {
      const payload: ReviewItemUpdate = {
        ...(updates.title !== undefined ? { title: updates.title.trim() } : {}),
        ...(updates.content !== undefined ? { content: updates.content.trim() } : {}),
        ...(updates.type !== undefined ? { type: updates.type } : {}),
        ...(updates.subject_id !== undefined ? { subject_id: updates.subject_id || null } : {}),
        ...(updates.task_id !== undefined ? { task_id: updates.task_id || null } : {}),
      }

      const { data, error } = await supabase
        .from('review_items')
        .update(payload)
        .eq('id', id)
        .select('*, subject:subjects(id, name, color), task:tasks(id, title)')
        .single()

      if (error) throw error
      return data as ReviewItemWithSubject
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: REVIEWS_QUERY_KEY })
    },
  })
}

export const useDeleteReviewItemMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('review_items').delete().eq('id', id)
      if (error) throw error
      return id
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: REVIEWS_QUERY_KEY })
    },
  })
}

export const useSubmitReviewMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      item,
      rating,
    }: {
      item: ReviewItemWithSubject
      rating: SM2Rating
    }) => {
      const sm2Result = calculateSM2({
        rating,
        interval_days: item.interval_days,
        repetitions: item.repetitions,
        ease_factor: item.ease_factor,
      })

      const nowIso = new Date().toISOString()

      // 1. Log review result
      const { error: logError } = await supabase.from('review_logs').insert({
        review_item_id: item.id,
        rating,
        scheduled_days: sm2Result.interval_days,
        reviewed_at: nowIso,
      })
      if (logError) throw logError

      // 2. Update item with new SM-2 parameters
      const { data, error: updateError } = await supabase
        .from('review_items')
        .update({
          ease_factor: sm2Result.ease_factor,
          interval_days: sm2Result.interval_days,
          repetitions: sm2Result.repetitions,
          next_review_date: sm2Result.next_review_date,
          last_reviewed_at: nowIso,
        })
        .eq('id', item.id)
        .select('*, subject:subjects(id, name, color), task:tasks(id, title)')
        .single()

      if (updateError) throw updateError
      return { updatedItem: data as ReviewItemWithSubject, sm2Result }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: REVIEWS_QUERY_KEY })
      queryClient.invalidateQueries({ queryKey: REVIEW_LOGS_QUERY_KEY })
      queryClient.invalidateQueries({ queryKey: ['metrics'] })
    },
  })
}
