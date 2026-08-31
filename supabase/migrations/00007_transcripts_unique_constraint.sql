-- ============================================
-- ClassMate AI — Add Unique Constraint to Transcripts
-- ============================================
-- Run this in: Supabase Dashboard → SQL Editor
-- This fixes the upsert in the transcribe-lecture Edge Function

-- Add unique constraint on (lecture_id, user_id) for upsert support
ALTER TABLE public.transcripts 
ADD CONSTRAINT transcripts_lecture_user_unique 
UNIQUE (lecture_id, user_id);

-- Update the index to be unique
DROP INDEX IF EXISTS idx_transcripts_lecture_id;
CREATE UNIQUE INDEX idx_transcripts_lecture_id ON public.transcripts(lecture_id, user_id);
