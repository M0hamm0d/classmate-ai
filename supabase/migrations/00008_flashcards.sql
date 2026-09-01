-- ============================================
-- ClassMate AI — Flashcards
-- ============================================
-- Run this in: Supabase Dashboard → SQL Editor

-- ============================================
-- 1. FLASHCARDS
-- ============================================
-- AI-generated and user-editable flashcards for lectures.

create table public.flashcards (
  id               uuid primary key default gen_random_uuid(),
  lecture_id       uuid not null references public.lectures(id) on delete cascade,
  user_id          uuid not null references auth.users(id) on delete cascade,

  -- Card content
  front            text not null,          -- Question / term / prompt
  back             text not null,          -- Answer / definition / explanation
  category         text not null default 'concept',  -- concept | definition | formula | process | fact | relationship

  -- Study metadata
  difficulty       text not null default 'new',  -- new | easy | hard
  times_studied    integer not null default 0,
  last_studied_at  timestamptz,

  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

comment on table public.flashcards is 'AI-generated flashcards for lecture review';
comment on column public.flashcards.front is 'Question or term shown to student';
comment on column public.flashcards.back is 'Answer or definition revealed by student';
comment on column public.flashcards.category is 'Type: concept, definition, formula, process, fact, relationship';
comment on column public.flashcards.difficulty is 'Study difficulty: new, easy, hard';

-- Indexes for common queries
create index idx_flashcards_lecture_id on public.flashcards(lecture_id);
create index idx_flashcards_user_id on public.flashcards(user_id);
create index idx_flashcards_category on public.flashcards(category);
create index idx_flashcards_difficulty on public.flashcards(difficulty);

-- Updated_at trigger
create trigger set_updated_at
  before update on public.flashcards
  for each row execute function public.handle_updated_at();

-- RLS
alter table public.flashcards enable row level security;

create policy "Users can view own flashcards"
  on public.flashcards for select
  using (auth.uid() = user_id);

create policy "Users can create own flashcards"
  on public.flashcards for insert
  with check (auth.uid() = user_id);

create policy "Users can update own flashcards"
  on public.flashcards for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own flashcards"
  on public.flashcards for delete
  using (auth.uid() = user_id);
