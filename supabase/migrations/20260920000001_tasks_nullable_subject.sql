-- ==============================================================================
-- Migration: Make tasks.subject_id nullable for quick-add / uncategorized tasks
-- ==============================================================================

ALTER TABLE public.tasks ALTER COLUMN subject_id DROP NOT NULL;

-- Update foreign key to set null on subject deletion
ALTER TABLE public.tasks
  DROP CONSTRAINT IF EXISTS tasks_subject_id_fkey,
  ADD CONSTRAINT tasks_subject_id_fkey
    FOREIGN KEY (subject_id) REFERENCES public.subjects(id) ON DELETE SET NULL;
