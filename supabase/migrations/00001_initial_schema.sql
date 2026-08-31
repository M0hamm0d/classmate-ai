-- ============================================
-- ClassMate AI — Initial Database Schema
-- ============================================
-- Run this in: Supabase Dashboard → SQL Editor
-- Or via: supabase db push / supabase migration up

-- ── Enable UUID generation ──
create extension if not exists "uuid-ossp";

-- ============================================
-- 1. PROFILES
-- ============================================
-- One row per authenticated user, created automatically on signup.

create table public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  full_name  text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'User profile data linked to Supabase auth.users';

-- Prevent direct inserts — only the trigger should create profiles
-- (We use a function + trigger below instead)

-- ============================================
-- 2. COURSES
-- ============================================

create table public.courses (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  name          text not null,
  code          text,
  lecturer_name text,
  description   text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

comment on table public.courses is 'Courses belonging to a user';

-- ============================================
-- 3. LECTURES
-- ============================================

create type public.lecture_status as enum (
  'draft',
  'recording',
  'uploading',
  'processing',
  'ready',
  'failed'
);

create table public.lectures (
  id               uuid primary key default gen_random_uuid(),
  course_id        uuid not null references public.courses(id) on delete cascade,
  user_id          uuid not null references auth.users(id) on delete cascade,
  title            text not null,
  description      text,
  lecture_date     date,
  duration_seconds integer,
  status           public.lecture_status not null default 'draft',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

comment on table public.lectures is 'Lectures belonging to a course and user';

-- ============================================
-- 4. RECORDINGS
-- ============================================

create table public.recordings (
  id               uuid primary key default gen_random_uuid(),
  lecture_id       uuid not null references public.lectures(id) on delete cascade,
  user_id          uuid not null references auth.users(id) on delete cascade,
  storage_path     text not null,
  duration_seconds integer,
  file_size        bigint,
  created_at       timestamptz not null default now()
);

comment on table public.recordings is 'Audio recordings attached to lectures';

-- ============================================
-- 5. INDEXES
-- ============================================
-- Optimize the most common query patterns: user lookups, course→lecture, lecture→recording.

-- courses: find all courses for a user
create index idx_courses_user_id on public.courses(user_id);

-- lectures: find all lectures for a user
create index idx_lectures_user_id on public.lectures(user_id);

-- lectures: find all lectures in a course
create index idx_lectures_course_id on public.lectures(course_id);

-- lectures: filter by status (e.g., "show me all processing lectures")
create index idx_lectures_status on public.lectures(status);

-- lectures: filter by date (e.g., "lectures this week")
create index idx_lectures_date on public.lectures(lecture_date);

-- recordings: find all recordings for a lecture
create index idx_recordings_lecture_id on public.recordings(lecture_id);

-- recordings: find all recordings for a user
create index idx_recordings_user_id on public.recordings(user_id);

-- ============================================
-- 6. UPDATED_AT TRIGGER
-- ============================================
-- Automatically set updated_at on any row modification.

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

create trigger set_updated_at
  before update on public.courses
  for each row execute function public.handle_updated_at();

create trigger set_updated_at
  before update on public.lectures
  for each row execute function public.handle_updated_at();

-- ============================================
-- 7. PROFILE AUTO-CREATION ON SIGNUP
-- ============================================
-- When a new user confirms their email, automatically create a profile row.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', null)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================
-- 8. ROW LEVEL SECURITY (RLS)
-- ============================================
-- Every table: users can only access their own rows.

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.lectures enable row level security;
alter table public.recordings enable row level security;

-- ── PROFILES ──
-- Users can read their own profile
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

-- Users can update their own profile
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Profile inserts are handled by the trigger (security definer),
-- but we allow the authenticated user to insert their own row as a fallback.
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- ── COURSES ──
create policy "Users can view own courses"
  on public.courses for select
  using (auth.uid() = user_id);

create policy "Users can create own courses"
  on public.courses for insert
  with check (auth.uid() = user_id);

create policy "Users can update own courses"
  on public.courses for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own courses"
  on public.courses for delete
  using (auth.uid() = user_id);

-- ── LECTURES ──
create policy "Users can view own lectures"
  on public.lectures for select
  using (auth.uid() = user_id);

create policy "Users can create own lectures"
  on public.lectures for insert
  with check (auth.uid() = user_id);

create policy "Users can update own lectures"
  on public.lectures for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own lectures"
  on public.lectures for delete
  using (auth.uid() = user_id);

-- ── RECORDINGS ──
create policy "Users can view own recordings"
  on public.recordings for select
  using (auth.uid() = user_id);

create policy "Users can create own recordings"
  on public.recordings for insert
  with check (auth.uid() = user_id);

create policy "Users can delete own recordings"
  on public.recordings for delete
  using (auth.uid() = user_id);
