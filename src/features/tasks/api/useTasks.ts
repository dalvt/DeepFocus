import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { TaskWithSubject, TaskFormData, TaskStatus, TaskPriority, TaskType } from '../types'
import type { TaskInsert, TaskUpdate } from '@/types/database.types'

export const TASKS_QUERY_KEY = ['tasks'] as const

export const useTasksQuery = () => {
  return useQuery({
    queryKey: TASKS_QUERY_KEY,
    queryFn: async (): Promise<TaskWithSubject[]> => {
      const { data, error } = await supabase
        .from('tasks')
        .select('*, subject:subjects(id, name, color)')
        .order('due_date', { ascending: true, nullsFirst: false })
        .order('created_at', { ascending: false })

      if (error) {
        throw error
      }

      return (data || []) as TaskWithSubject[]
    },
  })
}

export const useCreateTaskMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (
      formData: Partial<TaskFormData> & { title: string; subject_name?: string },
    ) => {
      const payload: TaskInsert = {
        title: formData.title.trim() || 'Untitled Task',
        description: formData.description?.trim() || null,
        due_date: formData.due_date || null,
        priority: (formData.priority as TaskPriority) || 'med',
        status: (formData.status as TaskStatus) || 'pending',
        type: (formData.type as TaskType) || 'task',
        subject_id: formData.subject_id || null,
      }

      const { data, error } = await supabase
        .from('tasks')
        .insert(payload)
        .select('*, subject:subjects(id, name, color)')
        .single()

      if (error) throw error
      return data as TaskWithSubject
    },
    onMutate: async (newTaskInput) => {
      await queryClient.cancelQueries({ queryKey: TASKS_QUERY_KEY })
      const previousTasks = queryClient.getQueryData<TaskWithSubject[]>(TASKS_QUERY_KEY)

      const optimisticTask: TaskWithSubject = {
        id: 'temp-' + Date.now(),
        user_id: 'temp-user',
        title: newTaskInput.title || 'Untitled Task',
        description: newTaskInput.description || null,
        due_date: newTaskInput.due_date || null,
        priority: newTaskInput.priority || 'med',
        status: newTaskInput.status || 'pending',
        type: newTaskInput.type || 'task',
        subject_id: newTaskInput.subject_id || null,
        created_at: new Date().toISOString(),
        subject: null,
      }

      queryClient.setQueryData<TaskWithSubject[]>(TASKS_QUERY_KEY, (old = []) => [
        optimisticTask,
        ...old,
      ])

      return { previousTasks }
    },
    onError: (_err, _vars, context) => {
      if (context?.previousTasks) {
        queryClient.setQueryData(TASKS_QUERY_KEY, context.previousTasks)
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: TASKS_QUERY_KEY })
      queryClient.invalidateQueries({ queryKey: ['subjects'] })
    },
  })
}

export const useUpdateTaskMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, data: formData }: { id: string; data: Partial<TaskFormData> }) => {
      const payload: TaskUpdate = {}
      if (formData.title !== undefined) payload.title = formData.title.trim()
      if (formData.description !== undefined)
        payload.description = formData.description?.trim() || null
      if (formData.due_date !== undefined) payload.due_date = formData.due_date || null
      if (formData.priority !== undefined) payload.priority = formData.priority
      if (formData.status !== undefined) payload.status = formData.status
      if (formData.type !== undefined) payload.type = formData.type
      if (formData.subject_id !== undefined) payload.subject_id = formData.subject_id || null

      const { data, error } = await supabase
        .from('tasks')
        .update(payload)
        .eq('id', id)
        .select('*, subject:subjects(id, name, color)')
        .single()

      if (error) throw error
      return data as TaskWithSubject
    },
    onMutate: async ({ id, data: updateData }) => {
      await queryClient.cancelQueries({ queryKey: TASKS_QUERY_KEY })
      const previousTasks = queryClient.getQueryData<TaskWithSubject[]>(TASKS_QUERY_KEY)

      queryClient.setQueryData<TaskWithSubject[]>(TASKS_QUERY_KEY, (old = []) =>
        old.map((task) => (task.id === id ? { ...task, ...updateData } : task)),
      )

      return { previousTasks }
    },
    onError: (_err, _vars, context) => {
      if (context?.previousTasks) {
        queryClient.setQueryData(TASKS_QUERY_KEY, context.previousTasks)
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: TASKS_QUERY_KEY })
      queryClient.invalidateQueries({ queryKey: ['subjects'] })
    },
  })
}

export const useToggleTaskStatusMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: TaskStatus }) => {
      const { data, error } = await supabase
        .from('tasks')
        .update({ status })
        .eq('id', id)
        .select('*, subject:subjects(id, name, color)')
        .single()

      if (error) throw error
      return data as TaskWithSubject
    },
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({ queryKey: TASKS_QUERY_KEY })
      const previousTasks = queryClient.getQueryData<TaskWithSubject[]>(TASKS_QUERY_KEY)

      queryClient.setQueryData<TaskWithSubject[]>(TASKS_QUERY_KEY, (old = []) =>
        old.map((task) => (task.id === id ? { ...task, status } : task)),
      )

      return { previousTasks }
    },
    onError: (_err, _vars, context) => {
      if (context?.previousTasks) {
        queryClient.setQueryData(TASKS_QUERY_KEY, context.previousTasks)
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: TASKS_QUERY_KEY })
      queryClient.invalidateQueries({ queryKey: ['subjects'] })
    },
  })
}

export const useDeleteTaskMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('tasks').delete().eq('id', id)
      if (error) throw error
      return id
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: TASKS_QUERY_KEY })
      const previousTasks = queryClient.getQueryData<TaskWithSubject[]>(TASKS_QUERY_KEY)

      queryClient.setQueryData<TaskWithSubject[]>(TASKS_QUERY_KEY, (old = []) =>
        old.filter((task) => task.id !== id),
      )

      return { previousTasks }
    },
    onError: (_err, _vars, context) => {
      if (context?.previousTasks) {
        queryClient.setQueryData(TASKS_QUERY_KEY, context.previousTasks)
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: TASKS_QUERY_KEY })
      queryClient.invalidateQueries({ queryKey: ['subjects'] })
    },
  })
}
