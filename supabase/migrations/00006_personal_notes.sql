-- ============================================
-- ClassMate AI — Personal Notes
-- ============================================
-- Run this in: Supabase Dashboard → SQL Editor

create table public.personal_notes (
  id         uuid primary key default gen_random_uuid(),
  lecture_id uuid not null references public.lectures(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  content    text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.personal_notes is 'Student-owned personal notes for lectures';

-- One note per lecture per user (simple design)
create unique index idx_personal_notes_lecture_user
  on public.personal_notes(lecture_id, user_id);

create index idx_personal_notes_user_id on public.personal_notes(user_id);

-- Updated_at trigger
create trigger set_updated_at
  before update on public.personal_notes
  for each row execute function public.handle_updated_at();

-- RLS
alter table public.personal_notes enable row level security;

create policy "Users can view own notes"
  on public.personal_notes for select
  using (auth.uid() = user_id);

create policy "Users can create own notes"
  on public.personal_notes for insert
  with check (auth.uid() = user_id);

create policy "Users can update own notes"
  on public.personal_notes for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own notes"
  on public.personal_notes for delete
  using (auth.uid() = user_id);
