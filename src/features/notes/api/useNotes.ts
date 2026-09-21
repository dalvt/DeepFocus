import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { NoteWithDetails, NoteFormData } from '../types'
import type { NoteInsert, NoteUpdate } from '@/types/database.types'

export const NOTES_QUERY_KEY = ['notes'] as const

export const useNotesQuery = () => {
  return useQuery({
    queryKey: NOTES_QUERY_KEY,
    queryFn: async (): Promise<NoteWithDetails[]> => {
      const { data, error } = await supabase
        .from('notes')
        .select('*, subject:subjects(id, name, color), task:tasks(id, title)')
        .order('updated_at', { ascending: false })

      if (error) throw error
      return (data || []) as NoteWithDetails[]
    },
  })
}

export const useCreateNoteMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (formData: NoteFormData) => {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) throw new Error('User not authenticated')

      const payload: NoteInsert = {
        user_id: user.id,
        subject_id: formData.subject_id || null,
        task_id: formData.task_id || null,
        content: formData.content.trim(),
      }

      const { data, error } = await supabase
        .from('notes')
        .insert(payload)
        .select('*, subject:subjects(id, name, color), task:tasks(id, title)')
        .single()

      if (error) throw error
      return data as NoteWithDetails
    },
    onMutate: async (newNoteData) => {
      await queryClient.cancelQueries({ queryKey: NOTES_QUERY_KEY })
      const previous = queryClient.getQueryData<NoteWithDetails[]>(NOTES_QUERY_KEY) || []

      const optimisticNote: NoteWithDetails = {
        id: 'temp-' + Date.now(),
        user_id: 'temp-user',
        subject_id: newNoteData.subject_id || null,
        task_id: newNoteData.task_id || null,
        content: newNoteData.content,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        subject: null,
        task: null,
      }

      queryClient.setQueryData<NoteWithDetails[]>(NOTES_QUERY_KEY, [optimisticNote, ...previous])
      return { previous }
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(NOTES_QUERY_KEY, context.previous)
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: NOTES_QUERY_KEY })
    },
  })
}

export const useUpdateNoteMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, data: formData }: { id: string; data: Partial<NoteFormData> }) => {
      const payload: NoteUpdate = {
        updated_at: new Date().toISOString(),
      }
      if (formData.content !== undefined) payload.content = formData.content.trim()
      if (formData.subject_id !== undefined) payload.subject_id = formData.subject_id || null
      if (formData.task_id !== undefined) payload.task_id = formData.task_id || null

      const { data, error } = await supabase
        .from('notes')
        .update(payload)
        .eq('id', id)
        .select('*, subject:subjects(id, name, color), task:tasks(id, title)')
        .single()

      if (error) throw error
      return data as NoteWithDetails
    },
    onMutate: async ({ id, data: updateData }) => {
      await queryClient.cancelQueries({ queryKey: NOTES_QUERY_KEY })
      const previous = queryClient.getQueryData<NoteWithDetails[]>(NOTES_QUERY_KEY) || []

      queryClient.setQueryData<NoteWithDetails[]>(NOTES_QUERY_KEY, (old = []) =>
        old.map((n) =>
          n.id === id
            ? {
                ...n,
                ...updateData,
                updated_at: new Date().toISOString(),
              }
            : n,
        ),
      )

      return { previous }
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(NOTES_QUERY_KEY, context.previous)
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: NOTES_QUERY_KEY })
    },
  })
}

export const useDeleteNoteMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('notes').delete().eq('id', id)
      if (error) throw error
      return id
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: NOTES_QUERY_KEY })
      const previous = queryClient.getQueryData<NoteWithDetails[]>(NOTES_QUERY_KEY) || []

      queryClient.setQueryData<NoteWithDetails[]>(NOTES_QUERY_KEY, (old = []) =>
        old.filter((n) => n.id !== id),
      )

      return { previous }
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(NOTES_QUERY_KEY, context.previous)
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: NOTES_QUERY_KEY })
    },
  })
}
