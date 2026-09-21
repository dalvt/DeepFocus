import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { SubjectWithStats, SubjectFormData } from '../types'
import type { SubjectInsert, SubjectUpdate } from '@/types/database.types'

export const SUBJECTS_QUERY_KEY = ['subjects'] as const

export const useSubjectsQuery = () => {
  return useQuery({
    queryKey: SUBJECTS_QUERY_KEY,
    queryFn: async (): Promise<SubjectWithStats[]> => {
      const { data, error } = await supabase
        .from('subjects')
        .select('*, tasks(id, status)')
        .order('name', { ascending: true })

      if (error) {
        throw error
      }

      return (data || []).map((sub) => ({
        ...sub,
        activeTasksCount: (sub.tasks || []).filter((t) => t.status !== 'done').length,
      }))
    },
  })
}

export const useCreateSubjectMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (formData: SubjectFormData) => {
      const payload: SubjectInsert = {
        name: formData.name.trim(),
        color: formData.color,
        professor: formData.professor.trim() || null,
        credits: Number(formData.credits) || 3,
      }

      const { data, error } = await supabase.from('subjects').insert(payload).select().single()

      if (error) throw error
      return data
    },
    onMutate: async (newSubjectData) => {
      await queryClient.cancelQueries({ queryKey: SUBJECTS_QUERY_KEY })
      const previousSubjects = queryClient.getQueryData<SubjectWithStats[]>(SUBJECTS_QUERY_KEY)

      const optimisticSubject: SubjectWithStats = {
        id: 'temp-' + Date.now(),
        user_id: 'temp-user',
        name: newSubjectData.name,
        color: newSubjectData.color,
        professor: newSubjectData.professor || null,
        credits: newSubjectData.credits,
        created_at: new Date().toISOString(),
        activeTasksCount: 0,
        tasks: [],
      }

      queryClient.setQueryData<SubjectWithStats[]>(SUBJECTS_QUERY_KEY, (old = []) => [
        ...old,
        optimisticSubject,
      ])

      return { previousSubjects }
    },
    onError: (_err, _vars, context) => {
      if (context?.previousSubjects) {
        queryClient.setQueryData(SUBJECTS_QUERY_KEY, context.previousSubjects)
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: SUBJECTS_QUERY_KEY })
    },
  })
}

export const useUpdateSubjectMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, data: formData }: { id: string; data: Partial<SubjectFormData> }) => {
      const payload: SubjectUpdate = {}
      if (formData.name !== undefined) payload.name = formData.name.trim()
      if (formData.color !== undefined) payload.color = formData.color
      if (formData.professor !== undefined) payload.professor = formData.professor.trim() || null
      if (formData.credits !== undefined) payload.credits = Number(formData.credits)

      const { data, error } = await supabase
        .from('subjects')
        .update(payload)
        .eq('id', id)
        .select()
        .single()

      if (error) throw error
      return data
    },
    onMutate: async ({ id, data: updateData }) => {
      await queryClient.cancelQueries({ queryKey: SUBJECTS_QUERY_KEY })
      const previousSubjects = queryClient.getQueryData<SubjectWithStats[]>(SUBJECTS_QUERY_KEY)

      queryClient.setQueryData<SubjectWithStats[]>(SUBJECTS_QUERY_KEY, (old = []) =>
        old.map((sub) =>
          sub.id === id
            ? {
                ...sub,
                ...updateData,
                professor:
                  updateData.professor !== undefined ? updateData.professor || null : sub.professor,
              }
            : sub,
        ),
      )

      return { previousSubjects }
    },
    onError: (_err, _vars, context) => {
      if (context?.previousSubjects) {
        queryClient.setQueryData(SUBJECTS_QUERY_KEY, context.previousSubjects)
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: SUBJECTS_QUERY_KEY })
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
    },
  })
}

export const useDeleteSubjectMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('subjects').delete().eq('id', id)
      if (error) throw error
      return id
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: SUBJECTS_QUERY_KEY })
      const previousSubjects = queryClient.getQueryData<SubjectWithStats[]>(SUBJECTS_QUERY_KEY)

      queryClient.setQueryData<SubjectWithStats[]>(SUBJECTS_QUERY_KEY, (old = []) =>
        old.filter((sub) => sub.id !== id),
      )

      return { previousSubjects }
    },
    onError: (_err, _vars, context) => {
      if (context?.previousSubjects) {
        queryClient.setQueryData(SUBJECTS_QUERY_KEY, context.previousSubjects)
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: SUBJECTS_QUERY_KEY })
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
    },
  })
}
