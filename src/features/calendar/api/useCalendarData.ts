import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type {
  StudyBlockWithSubject,
  RecurringEventWithSubject,
  StudyBlockFormData,
  RecurringEventFormData,
} from '../types'
import type {
  StudyBlockInsert,
  StudyBlockUpdate,
  RecurringEventInsert,
} from '@/types/database.types'

export const STUDY_BLOCKS_QUERY_KEY = ['study_blocks'] as const
export const RECURRING_EVENTS_QUERY_KEY = ['recurring_events'] as const

export const useStudyBlocksQuery = () => {
  return useQuery({
    queryKey: STUDY_BLOCKS_QUERY_KEY,
    queryFn: async (): Promise<StudyBlockWithSubject[]> => {
      const { data, error } = await supabase
        .from('study_blocks')
        .select('*, subject:subjects(id, name, color), task:tasks(id, title)')
        .order('start_time', { ascending: true })

      if (error) throw error
      return (data || []) as StudyBlockWithSubject[]
    },
  })
}

export const useCreateStudyBlockMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (formData: StudyBlockFormData) => {
      const payload: StudyBlockInsert = {
        subject_id: formData.subject_id,
        task_id: formData.task_id || null,
        start_time: formData.start_time,
        end_time: formData.end_time,
        planned: formData.planned,
        type: formData.type,
      }

      const { data, error } = await supabase
        .from('study_blocks')
        .insert(payload)
        .select('*, subject:subjects(id, name, color), task:tasks(id, title)')
        .single()

      if (error) throw error
      return data as StudyBlockWithSubject
    },
    onMutate: async (newBlock) => {
      await queryClient.cancelQueries({ queryKey: STUDY_BLOCKS_QUERY_KEY })
      const previous = queryClient.getQueryData<StudyBlockWithSubject[]>(STUDY_BLOCKS_QUERY_KEY)

      const optimisticBlock: StudyBlockWithSubject = {
        id: 'temp-' + Date.now(),
        user_id: 'temp-user',
        subject_id: newBlock.subject_id,
        task_id: newBlock.task_id || null,
        start_time: newBlock.start_time,
        end_time: newBlock.end_time,
        planned: newBlock.planned,
        type: newBlock.type,
        created_at: new Date().toISOString(),
        subject: null,
        task: null,
      }

      queryClient.setQueryData<StudyBlockWithSubject[]>(STUDY_BLOCKS_QUERY_KEY, (old = []) => [
        ...old,
        optimisticBlock,
      ])

      return { previous }
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(STUDY_BLOCKS_QUERY_KEY, context.previous)
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: STUDY_BLOCKS_QUERY_KEY })
    },
  })
}

export const useUpdateStudyBlockMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      id,
      data: formData,
    }: {
      id: string
      data: Partial<StudyBlockFormData>
    }) => {
      const payload: StudyBlockUpdate = {}
      if (formData.subject_id !== undefined) payload.subject_id = formData.subject_id
      if (formData.task_id !== undefined) payload.task_id = formData.task_id || null
      if (formData.start_time !== undefined) payload.start_time = formData.start_time
      if (formData.end_time !== undefined) payload.end_time = formData.end_time
      if (formData.planned !== undefined) payload.planned = formData.planned
      if (formData.type !== undefined) payload.type = formData.type

      const { data, error } = await supabase
        .from('study_blocks')
        .update(payload)
        .eq('id', id)
        .select('*, subject:subjects(id, name, color), task:tasks(id, title)')
        .single()

      if (error) throw error
      return data as StudyBlockWithSubject
    },
    onMutate: async ({ id, data: updateData }) => {
      await queryClient.cancelQueries({ queryKey: STUDY_BLOCKS_QUERY_KEY })
      const previous = queryClient.getQueryData<StudyBlockWithSubject[]>(STUDY_BLOCKS_QUERY_KEY)

      queryClient.setQueryData<StudyBlockWithSubject[]>(STUDY_BLOCKS_QUERY_KEY, (old = []) =>
        old.map((block) => (block.id === id ? { ...block, ...updateData } : block)),
      )

      return { previous }
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(STUDY_BLOCKS_QUERY_KEY, context.previous)
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: STUDY_BLOCKS_QUERY_KEY })
    },
  })
}

export const useDeleteStudyBlockMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('study_blocks').delete().eq('id', id)
      if (error) throw error
      return id
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: STUDY_BLOCKS_QUERY_KEY })
      const previous = queryClient.getQueryData<StudyBlockWithSubject[]>(STUDY_BLOCKS_QUERY_KEY)

      queryClient.setQueryData<StudyBlockWithSubject[]>(STUDY_BLOCKS_QUERY_KEY, (old = []) =>
        old.filter((b) => b.id !== id),
      )

      return { previous }
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(STUDY_BLOCKS_QUERY_KEY, context.previous)
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: STUDY_BLOCKS_QUERY_KEY })
    },
  })
}

export const useRecurringEventsQuery = () => {
  return useQuery({
    queryKey: RECURRING_EVENTS_QUERY_KEY,
    queryFn: async (): Promise<RecurringEventWithSubject[]> => {
      const { data, error } = await supabase
        .from('recurring_events')
        .select('*, subject:subjects(id, name, color)')
        .order('day_of_week', { ascending: true })
        .order('start_time', { ascending: true })

      if (error) throw error
      return (data || []) as RecurringEventWithSubject[]
    },
  })
}

export const useCreateRecurringEventMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (formData: RecurringEventFormData) => {
      const payload: RecurringEventInsert = {
        subject_id: formData.subject_id,
        title: formData.title.trim(),
        day_of_week: formData.day_of_week,
        start_time: formData.start_time,
        end_time: formData.end_time,
      }

      const { data, error } = await supabase
        .from('recurring_events')
        .insert(payload)
        .select('*, subject:subjects(id, name, color)')
        .single()

      if (error) throw error
      return data as RecurringEventWithSubject
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: RECURRING_EVENTS_QUERY_KEY })
    },
  })
}

export const useDeleteRecurringEventMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('recurring_events').delete().eq('id', id)
      if (error) throw error
      return id
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: RECURRING_EVENTS_QUERY_KEY })
    },
  })
}

export const useUpdateRecurringEventMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      id,
      data: formData,
    }: {
      id: string
      data: Partial<RecurringEventFormData>
    }) => {
      const payload: Partial<RecurringEventInsert> = {}
      if (formData.title !== undefined) payload.title = formData.title.trim()
      if (formData.subject_id !== undefined) payload.subject_id = formData.subject_id
      if (formData.day_of_week !== undefined) payload.day_of_week = formData.day_of_week
      if (formData.start_time !== undefined) payload.start_time = formData.start_time
      if (formData.end_time !== undefined) payload.end_time = formData.end_time

      const { data, error } = await supabase
        .from('recurring_events')
        .update(payload)
        .eq('id', id)
        .select('*, subject:subjects(id, name, color)')
        .single()

      if (error) throw error
      return data as RecurringEventWithSubject
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: RECURRING_EVENTS_QUERY_KEY })
    },
  })
}
