-- ============================================
-- ClassMate AI — Recordings Storage Bucket
-- ============================================
-- Run this in: Supabase Dashboard → SQL Editor
-- Or via: supabase db push

-- Create a private storage bucket for audio recordings
-- Files are organized as: {user_id}/{course_id}/{lecture_id}/{timestamp}.{ext}
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'recordings',
  'recordings',
  false,                         -- private: not publicly accessible
  104857600,                     -- 100MB max file size
  array['audio/webm', 'audio/ogg', 'audio/wav', 'audio/mpeg', 'audio/mp4']
);

-- ── RLS Policies for storage.objects ──

-- Users can upload files to their own folder path
-- Path must start with their user_id
create policy "Users can upload own recordings"
  on storage.objects for insert
  with check (
    bucket_id = 'recordings'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Users can read their own recordings
create policy "Users can read own recordings"
  on storage.objects for select
  using (
    bucket_id = 'recordings'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Users can delete their own recordings
create policy "Users can delete own recordings"
  on storage.objects for delete
  using (
    bucket_id = 'recordings'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
