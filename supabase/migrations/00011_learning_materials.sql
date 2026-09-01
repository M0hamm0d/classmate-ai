-- ============================================
-- ClassMate AI — Learning Materials
-- ============================================
-- Run this in: Supabase Dashboard → SQL Editor

-- ============================================
-- 1. STORAGE BUCKET
-- ============================================
-- Private bucket for uploaded academic materials (PDFs, images, audio).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'materials',
  'materials',
  false,                         -- private: not publicly accessible
  52428800,                      -- 50MB max file size
  array[
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'audio/webm',
    'audio/ogg',
    'audio/wav',
    'audio/mpeg',
    'audio/mp4'
  ]
);

-- Storage RLS policies
-- Users can upload to their own folder
create policy "Users can upload own materials"
  on storage.objects for insert
  with check (
    bucket_id = 'materials'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Users can read their own materials
create policy "Users can read own materials"
  on storage.objects for select
  using (
    bucket_id = 'materials'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Users can delete their own materials
create policy "Users can delete own materials"
  on storage.objects for delete
  using (
    bucket_id = 'materials'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ============================================
-- 2. LEARNING MATERIALS TABLE
-- ============================================
-- Tracks uploaded files, their processing state, and extracted content.

create table public.learning_materials (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  course_id        uuid not null references public.courses(id) on delete cascade,
  lecture_id       uuid references public.lectures(id) on delete set null,

  -- File info
  file_name        text not null,
  file_type        text not null,         -- pdf | image | audio
  mime_type        text not null,
  file_size        bigint not null default 0,
  storage_path     text not null,

  -- Processing
  status           text not null default 'uploading',  -- uploading | processing | ready | failed
  error_message    text,

  -- Extracted content (populated after processing)
  extracted_text   text,                 -- full extracted text content
  summary          text,                 -- AI-generated summary (optional)
  metadata         jsonb default '{}',   -- page count, dimensions, duration, etc.

  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

comment on table public.learning_materials is 'Uploaded learning materials (PDFs, images, audio)';
comment on column public.learning_materials.file_type is 'pdf | image | audio';
comment on column public.learning_materials.status is 'uploading | processing | ready | failed';
comment on column public.learning_materials.extracted_text is 'Text extracted from the material by AI';

-- Indexes
create index idx_materials_user_id on public.learning_materials(user_id);
create index idx_materials_course_id on public.learning_materials(course_id);
create index idx_materials_lecture_id on public.learning_materials(lecture_id);
create index idx_materials_status on public.learning_materials(status);
create index idx_materials_file_type on public.learning_materials(file_type);

-- Updated_at trigger
create trigger set_updated_at
  before update on public.learning_materials
  for each row execute function public.handle_updated_at();

-- RLS
alter table public.learning_materials enable row level security;

create policy "Users can view own materials"
  on public.learning_materials for select
  using (auth.uid() = user_id);

create policy "Users can create own materials"
  on public.learning_materials for insert
  with check (auth.uid() = user_id);

create policy "Users can update own materials"
  on public.learning_materials for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own materials"
  on public.learning_materials for delete
  using (auth.uid() = user_id);
