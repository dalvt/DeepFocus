import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { StudySessionWithDetails, CreateStudySessionParams } from '../types'
import type { StudySessionInsert } from '@/types/database.types'

export const STUDY_SESSIONS_QUERY_KEY = ['study_sessions'] as const
export const TODAY_SESSIONS_QUERY_KEY = ['study_sessions', 'today'] as const

/**
 * Returns midnight of today in ISO format for the current user's timezone
 */
export const getStartOfTodayISO = (): string => {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  return start.toISOString()
}

/**
 * Query today's completed study sessions, ordered by started_at descending
 */
export const useTodaySessionsQuery = () => {
  return useQuery({
    queryKey: TODAY_SESSIONS_QUERY_KEY,
    queryFn: async (): Promise<StudySessionWithDetails[]> => {
      const todayISO = getStartOfTodayISO()

      const { data, error } = await supabase
        .from('study_sessions')
        .select(
          '*, subject:subjects(id, name, color), study_block:study_blocks(id, task_id, planned, type, task:tasks(id, title))',
        )
        .gte('started_at', todayISO)
        .order('started_at', { ascending: false })

      if (error) {
        throw error
      }

      return (data || []) as StudySessionWithDetails[]
    },
  })
}

/**
 * Mutation to create a completed study session.
 * Handles linking to an existing study block or creating an impromptu study block
 * if a specific task was selected without a prior scheduled block.
 */
export const useCreateStudySessionMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (params: CreateStudySessionParams): Promise<StudySessionWithDetails> => {
      let finalStudyBlockId: string | null = params.study_block_id || null

      // If a task is selected without an existing study block, create an impromptu study block
      if (!finalStudyBlockId && params.task_id) {
        const { data: createdBlock, error: blockError } = await supabase
          .from('study_blocks')
          .insert({
            subject_id: params.subject_id,
            task_id: params.task_id,
            start_time: params.started_at,
            end_time: new Date().toISOString(),
            planned: false,
            type: params.mode === 'manual' ? 'manual' : 'pomodoro',
          })
          .select('id')
          .single()

        if (blockError) {
          console.warn('Could not link task via impromptu study block:', blockError.message)
        } else if (createdBlock) {
          finalStudyBlockId = createdBlock.id
        }
      }

      const payload: StudySessionInsert = {
        subject_id: params.subject_id,
        duration_minutes: Math.max(1, params.duration_minutes),
        started_at: params.started_at,
        study_block_id: finalStudyBlockId,
      }

      const { data, error } = await supabase
        .from('study_sessions')
        .insert(payload)
        .select(
          '*, subject:subjects(id, name, color), study_block:study_blocks(id, task_id, planned, type, task:tasks(id, title))',
        )
        .single()

      if (error) throw error
      return data as StudySessionWithDetails
    },
    onMutate: async (newSessionParams) => {
      await queryClient.cancelQueries({ queryKey: TODAY_SESSIONS_QUERY_KEY })
      const previousSessions =
        queryClient.getQueryData<StudySessionWithDetails[]>(TODAY_SESSIONS_QUERY_KEY) || []

      const optimisticSession: StudySessionWithDetails = {
        id: 'temp-' + Date.now(),
        user_id: 'temp-user',
        subject_id: newSessionParams.subject_id,
        study_block_id: newSessionParams.study_block_id || null,
        duration_minutes: Math.max(1, newSessionParams.duration_minutes),
        started_at: newSessionParams.started_at,
        created_at: new Date().toISOString(),
        subject: null, // will be refreshed on settle
        study_block: null,
      }

      queryClient.setQueryData<StudySessionWithDetails[]>(TODAY_SESSIONS_QUERY_KEY, (old = []) => [
        optimisticSession,
        ...old,
      ])

      return { previousSessions }
    },
    onError: (_err, _vars, context) => {
      if (context?.previousSessions) {
        queryClient.setQueryData(TODAY_SESSIONS_QUERY_KEY, context.previousSessions)
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: STUDY_SESSIONS_QUERY_KEY })
      queryClient.invalidateQueries({ queryKey: ['study_blocks'] })
      queryClient.invalidateQueries({ queryKey: ['study-metrics'] })
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
    },
  })
}

/**
 * Mutation to delete a logged study session
 */
export const useDeleteStudySessionMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('study_sessions').delete().eq('id', id)
      if (error) throw error
      return id
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: TODAY_SESSIONS_QUERY_KEY })
      const previousSessions =
        queryClient.getQueryData<StudySessionWithDetails[]>(TODAY_SESSIONS_QUERY_KEY) || []

      queryClient.setQueryData<StudySessionWithDetails[]>(TODAY_SESSIONS_QUERY_KEY, (old = []) =>
        old.filter((s) => s.id !== id),
      )

      return { previousSessions }
    },
    onError: (_err, _vars, context) => {
      if (context?.previousSessions) {
        queryClient.setQueryData(TODAY_SESSIONS_QUERY_KEY, context.previousSessions)
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: STUDY_SESSIONS_QUERY_KEY })
      queryClient.invalidateQueries({ queryKey: ['study-metrics'] })
    },
  })
}
